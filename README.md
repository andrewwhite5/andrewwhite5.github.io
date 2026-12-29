# andrewwhite5.github.io

My personal site, built with [Observable Framework](https://observablehq.com/framework/). The site is a work in progress.

## Running it

```
npm.cmd install
npm.cmd run dev      # live preview at http://127.0.0.1:3000, only on your own computer
npm.cmd run build    # writes the finished site to dist/
npm.cmd test         # checks the sun, aurora, storm levels, NOAA reading, project links and the storm numbers on the page
```

`scripts/framework.js` turns off Framework's usage reporting and fetches a fresh space weather reading on every start or build.

## What's where

- `src/[page].md`: the page, its text, and the moves between its views. Every address (`/`, `/moon`, and each project, such as `/geomagnetic-storms`) is made from it.
- `src/projects.js`: the list of projects, and every address, title, and description
- `src/components/earth.js`: the 3D Earth and Moon, the aurora ring, and the camera moves, using three.js
- `src/components/moon.js`: where the Moon sits, and how the camera swings around to it
- `src/components/terrain.js`: the simulated Moon ground and rover view on the rover page
- `src/images/icon.png`: the AW icon shown in browser tabs
- `src/images/icon-preview.png`: the orange version, used only in the local preview
- `src/images/share.jpg`: the picture apps show when someone shares a link to the site
- `src/images/earth-night.jpg`: NASA Earth Observatory's Black Marble 2016, shrunk to 4096 by 2048
- `src/images/moon.jpg`: the 4096 by 2048 color map from [NASA's CGI Moon Kit](https://svs.gsfc.nasa.gov/4720)
- `src/images/moon-slopes.jpg`: how the Moon's ground slopes, made from the same kit's elevation map by `scripts/moon_slopes.py`
- `src/images/earth-day.jpg`: NASA's Blue Marble Next Generation for December 2004, shrunk to 4096 by 2048
- `src/components/dst.js`: storm levels, storm strength, and how far the aurora reaches and how thick it is for a given Dst and local time
- `src/components/turn.js`: how far the globe tilts, and when its label shows
- `src/components/sun.js`: where the sun is overhead at a given time
- `src/components/sky.js`: the aurora backdrop, driven by Dst
- `src/components/trees.js`: the pine treetops below the sky
- `src/components/stormChart.js`: the May 2024 chart and its table
- `src/components/sunstorm.js`: the four animated scenes of how a geomagnetic storm happens
- `src/components/player.js`: the play button for the May 2024 replay
- `src/components/terms.js`: the short explanations that open from terms with a dotted underline
- `src/components/stormDots.js`: the two charts of how far each model missed every storm's peak, and their tables
- `src/components/svg.js`: helpers the charts share
- `src/components/gapChart.js`: the gap between the top two models in five versions of the test
- `src/components/errorBars.js`: the table of forecast errors, with bars
- `src/components/dates.js`: how dates and times are written
- `src/components/storms.js`: finds a storm's peak, averages how far a model missed it, and sets the pace of the replay
- `src/style.css`: the colors, fonts and layout
- `src/fonts/`: Instrument Sans and Instrument Serif, Latin letters only, from Google Fonts, with their SIL Open Font Licenses
- `src/data/space-weather.json.js`: saves the latest Dst when the site is built, using `latest-dst.js` to get it from NOAA
- `src/data/storms.json`: hourly Dst and forecasts for May 2024, how far each model missed every storm's peak (newer storms and the competition's), and each method's errors. Written by `scripts/export_storms.py` from the geomag-storm-forecast repo's results and saved forecasts
- `.github/workflows/publish.yml`: tests, builds and publishes the site on every push, and every hour so the saved Dst stays fresh
- `test/`: the checks that `npm.cmd test` runs

## Data

The Dst readings are provisional and come from the WDC for Geomagnetism, Kyoto, for non-commercial use.
