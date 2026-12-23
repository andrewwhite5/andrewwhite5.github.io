"""Writes src/data/storms.json from the geomag-storm-forecast repo's results.

The storm charts use the live satellite test: the same trained models run on archived real-time satellite
readings, the kind of data they were trained and judged on in the competition. The error table covers every
hour since 2021, which only NASA's OMNI data does.

Run it from inside that repo:  uv run python <path to this repo>/scripts/export_storms.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from geomag_storm_forecast import data
from geomag_storm_forecast.evaluate import by_target, main_measure, per_storm
from geomag_storm_forecast.storms import storm_list

OUT = Path(__file__).parents[1] / "src" / "data" / "storms.json"
MODELS = {"first": "bilstm", "second": "cnn2"}
METHODS = [  # name in the results files, id, whether it sees the latest Dst
    ("bilstm", "first", False), ("cnn2", "second", False), ("lstm", "tutorial", False),
    ("obrien_mcpherron", "formula", True), ("persistence", "persistence", True),
]


def runs(table, model):
    """The five training runs of a model, or the one row of a simple method."""
    return table[table["model"].str.fullmatch(rf"{model}(_seed\d)?")]


dst = data.kyoto_dst()
forecast = {}
for key, folder in MODELS.items():
    files = [pd.read_csv(f"models/{folder}/seed{s}/live_forecasts.csv", index_col=0, parse_dates=True) for s in range(5)]
    forecast[key] = (sum(f["t1"] for f in files) / 5).shift(1, freq="h")  # issued an hour before the hour it describes

storms = pd.read_csv("results/storm_list.csv")
per_storm_scores = pd.read_csv("results/per_storm_all_models.csv")
live = pd.read_csv("results/live_test_per_storm.csv")
overall = pd.read_csv("results/overall_all_models.csv", index_col=0).rename_axis("model").reset_index()


def peaks(scores):
    """How far each model's t+1 forecast peak was from the real one, for each storm, averaged over the five runs."""
    rows = []
    for storm, group in scores.query("horizon == 't+1'").groupby("storm_id"):
        miss = {key: round(float(runs(group, model)["peak_error"].abs().mean()), 2) for key, model in MODELS.items()}
        rows.append({"storm": storm, "observed": int(group["obs_min"].iloc[0]), **miss})
    return rows


def competition_scores():
    """The competition's test file, scored with the same storm rule and peak measure as the newer storms.

    Its three periods have no real dates, so each gets a made-up start year and its storms are only numbered.
    """
    second = [pd.read_csv(f"models/cnn2/seed{s}/private_test_predictions.csv") for s in range(5)]
    first = [np.load(f"models/bilstm/seed{s}/competition_forecasts.npy") for s in range(5)]
    truth = second[0]
    saved = json.loads(Path("results/port_check_bilstm.json").read_text())["seeds"]
    for s, f in enumerate(first):  # proves the two files list the same hours in the same order
        rmse = float(np.sqrt(np.nanmean((f - truth[["y0", "y1"]].to_numpy()) ** 2)))
        assert abs(rmse - saved[str(s)]["competition_test_rmse"]) < 0.001
    tables = []
    for i, period in enumerate(sorted(truth["period"].unique())):
        rows = (truth["period"] == period).to_numpy()
        time = pd.DatetimeIndex(pd.Timestamp(f"{1900 + 50 * i}-01-01") + pd.to_timedelta(truth["timedelta"][rows]))
        observed = pd.Series(truth["y0"].to_numpy()[rows], index=time)
        forecasts = {f"bilstm_seed{s}": by_target(pd.DataFrame(f[rows], index=time, columns=["t0", "t1"])) for s, f in enumerate(first)}
        forecasts |= {f"cnn2_seed{s}": by_target(f.loc[rows, ["t0", "t1"]].set_index(time)) for s, f in enumerate(second)}
        tables.append(per_storm(observed, forecasts, storm_list(observed)))
    return pd.concat(tables)


def clear(scores):
    return main_measure(scores, list(range(5)), "bilstm", "cnn2", ("second", "first"))["t+1"]


low = dst["2024-05-10":"2024-05-12"].idxmin()
hours = pd.date_range(low - pd.Timedelta("24h"), low + pd.Timedelta("72h"), freq="h")
may = [{"time": f"{t:%Y-%m-%dT%H:%MZ}", "observed": int(dst[t]),
        **{key: round(float(f[t]), 1) for key, f in forecast.items()}} for t in hours]

older = competition_scores()
competition = peaks(older)
# The rule set in advance (average peak miss, with a 95% range from resampling storms), on five versions of the test
tested = json.loads(Path("results/live_test.json").read_text())["first_vs_second_place"]
versions = {"nasa": tested["omni"]["all_27"], "nasaUnshifted": tested["omni_unshifted"]["all_27"],
            "satellites": tested["live"]["all_27"], "satellitesStrict": tested["live_strict"]["all_27"],
            "satellitesBest": tested["live"]["good_dscovr_21"]}
rule = [{"id": key, "storms": t["storms"], "first": round(t["first_place"], 1), "second": round(t["second_place"], 1),
         "gap": round(t["difference"], 1), "low": round(t["ci95"][0], 1), "high": round(t["ci95"][1], 1),
         "clear": t["clear_difference"]} for key, t in versions.items()]
newer = [{"storm": row.storm_id, "observed": int(row.min_dst),
          "first": round(float(row.first_place_live), 2), "second": round(float(row.second_place_live), 2)}
         for row in live.itertuples()]
for i, row in enumerate(competition, 1):
    row["storm"] = f"C{i}"
assert len(newer) == len(storms)

errors = []
for model, key, sees in METHODS:
    mean = runs(overall, model)[["rmse_all", "rmse_dst<=-100"]].mean()
    errors.append({"id": key, "all": round(float(mean.iloc[0]), 1), "strong": round(float(mean.iloc[1]), 1), "seesDst": sees})

result = {"may": may, "newer": newer, "competition": competition, "errors": errors, "rule": rule}
lines = [f' "{name}": [\n  ' + ",\n  ".join(json.dumps(row) for row in rows) + "\n ]" for name, rows in result.items()]
OUT.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf8", newline="\n")
print("competition", clear(older))
print(*rule, sep="\n")
