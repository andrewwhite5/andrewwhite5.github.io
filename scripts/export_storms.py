"""Writes src/data/storms.json from the geomag-storm-forecast repo's results.

Run it from inside that repo:  uv run python ../portfolio-hub/scripts/export_storms.py
"""
import json
from pathlib import Path

import pandas as pd
from geomag_storm_forecast import data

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
    files = [pd.read_csv(f"models/{folder}/seed{s}/omni_forecasts.csv", index_col=0, parse_dates=True) for s in range(5)]
    forecast[key] = (sum(f["t1"] for f in files) / 5).shift(1, freq="h")  # issued an hour before the hour it describes

storms = pd.read_csv("results/storm_list.csv")
per_storm = pd.read_csv("results/per_storm_all_models.csv").query("horizon == 't+1'")
overall = pd.read_csv("results/overall_all_models.csv", index_col=0).rename_axis("model").reset_index()


def window(low):
    hours = pd.date_range(pd.Timestamp(low) - pd.Timedelta("24h"), pd.Timestamp(low) + pd.Timedelta("72h"), freq="h")
    return [{"time": f"{t:%Y-%m-%dT%H:%MZ}", "observed": int(dst[t]),
             **{key: round(float(f[t]), 1) for key, f in forecast.items()}} for t in hours]


def around(start, end):
    return window(dst[start:end].idxmin())


peaks = []
for storm, rows in per_storm.groupby("storm_id"):
    miss = {key: round(float(runs(rows, model)["peak_error"].abs().mean()), 2) for key, model in MODELS.items()}
    peaks.append({"storm": storm, "observed": int(rows["obs_min"].iloc[0]), **miss})
assert len(peaks) == len(storms)

errors = []
for model, key, sees in METHODS:
    mean = runs(overall, model)[["rmse_all", "rmse_dst<=-100"]].mean()
    errors.append({"id": key, "all": round(mean.iloc[0], 1), "strong": round(mean.iloc[1], 1), "seesDst": sees})

result = {"may": around("2024-05-10", "2024-05-12"), "october": around("2024-10-10", "2024-10-12"), "peaks": peaks, "errors": errors}
lines = [f' "{name}": [\n  ' + ",\n  ".join(json.dumps(row) for row in rows) + "\n ]" for name, rows in result.items()]
OUT.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf8", newline="\n")
print(errors)
