# Train Math — Asset List

This document describes the assets in the current Train Math browser game.
The companion [ASSETS.csv](ASSETS.csv) provides individual file paths, source
URLs, measured file sizes, image dimensions, licences and notes.
It lists only assets used by the final game: 10 artwork images, 13 sound
recordings, 26 UI icons and the KAPLAY library (50 entries total).

## 1. Train artwork

| Train | Driving-car asset | Matching trailer | Formation | Source / credit |
| --- | --- | --- | --- | --- |
| Southeastern Class 375/6 Electrostar | `assets/art/train_commuter.png` | `assets/art/rail_car_se.png` | Four cars | WestRail642fan, Wikimedia Commons, CC BY-SA 4.0 |
| Thameslink Class 700/0 Desiro City | `assets/art/train_highspeed.png` | `assets/art/rail_car_700.png` | Eight cars | WestRail642fan, Wikimedia Commons, CC BY-SA 4.0 |
| Southeastern Class 465 Networker | `assets/art/train_networker.png` | `assets/art/rail_car_465.png` | Four cars | WestRail642fan, Wikimedia Commons, CC BY-SA 4.0 |

The sprites are individual-car crops from full-unit side-elevation diagrams.
Rear driving cars are mirrored during rendering. `assets/art/rail_car.png`
is an additional Class 375 trailer crop.

Original diagrams are bundled in `tools/reference/`:

- [Class 375 source](https://commons.wikimedia.org/wiki/File:Southeastern_Class_375-6_SE_Refurb.png): `class375_se_refurb.png`.
- [Class 700 source](https://commons.wikimedia.org/wiki/File:Thameslink_Class_700-0.png): `class700_0.png`.
- [Class 465 source](https://commons.wikimedia.org/wiki/File:Southeastern_Class_465.png): `class465.png`.

Full attribution and adaptation information:
[tools/reference/ATTRIBUTION.md](tools/reference/ATTRIBUTION.md).
Licence: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## 2. Environment image assets

| Asset | Purpose | Creation |
| --- | --- | --- |
| `assets/art/sky_atmosphere.png` | Atmospheric sky gradient and soft clouds | Original procedural Pillow artwork |
| `assets/art/landscape.png` | Layered distant wooded hills | Original procedural Pillow artwork |
| `assets/art/track_ballast.png` | Stone ballast, sleepers and side-on running rail | Original procedural Pillow artwork |
| `assets/art/station.png` | Earlier station-building illustration, retained in menu presentation | Original procedural Pillow artwork |
| `assets/art/building.png`, `house.png`, `office.png` | Earlier building sprites | Original procedural Pillow artwork |
| `assets/art/tree.png`, `pine.png`, `cow.png` | Earlier vegetation and livestock sprites | Original procedural Pillow artwork |
| `assets/art/beach.png`, `wave.png` | Earlier coastal sprites | Original procedural Pillow artwork |
| `assets/art/person.png`, `child.png` | Earlier passenger sprites | Original procedural Pillow artwork |

The earlier small scenery sprites are bundled and registered, but current
driving scenery is primarily drawn directly in code. Unused bundled sprites
are excluded from the CSV; registration/loading alone does not count as use.

### Code-drawn visual assets

These are original project drawing routines rather than separate image files:

| Asset group | Visible elements | Implementation |
| --- | --- | --- |
| UK station platforms | Brick faces, white coping, tactile paving, yellow safety line, end barriers | `drawStationPlatform()` in `script/simulator.js` |
| Station structures | Traditional canopies, metal brackets, glazed shelters, boundary fencing | `script/simulator.js` |
| Furniture and signage | Benches, bins, lamps, station names, platform numbers, Way out / Tickets signs, numbered stop boards | `script/simulator.js` |
| Departure boards | Amber monospace text; operator changes to Thameslink for Class 700 | `script/simulator.js` |
| Suburban scenery | Buildings, shops, cafés, trees, street lamps, parked cars | `drawRailwayScenery()` in `script/simulator.js` |
| Coastal scenery | Water, sailboats, beach huts, cottages, shoreline details | `script/simulator.js` |
| Countryside scenery | Fields, farmhouses, trees, fences, livestock | `script/simulator.js` |
| Interface | Panels, buttons, HUD, progress bar, question tiles, pause and results overlays | `script/game.js` |
| Speed boards and trackside structures | Speed-limit boards, fences and cable troughs | `script/game.js` |

Station structures are UK-inspired illustrations, not exact replicas of the
named stations. Platform length follows the selected train formation.

## 3. Recorded audio

All recordings are stored locally under `assets/audio/`; no runtime download
from the source website is required. Original bytes are retained.

| Train | Local files | Identification |
| --- | --- | --- |
| Class 375 | `class375_accelerate.ogg`, `class375_doors_open.ogg`, `class375_doors_close.ogg`, `class375_horn.ogg` | Related Electrostar/shared traction substitutes; not verified recordings of a Class 375 |
| Class 465 | `class465_accelerate.ogg`, `class465_decelerate.ogg`, `class465_doors_open.ogg`, `class465_doors_close.ogg`, `class465_horn.ogg` | Power, deceleration and doors are 465-labelled; horn is the shared `380_horn.ogg` linked on its SCR Wiki page |
| Class 700 | `class700_accelerate.ogg`, `class700_doors_open.ogg`, `class700_doors_close.ogg`, `class700_horn.ogg` | User-supplied Desiro City clips; source names include Class 717 and 707 |

**Source:** SCR Wiki / Fandom static media. Author and audio reuse licence
have not been established by the available file metadata. These recordings
are not original project audio and are not listed as openly licensed.

Exact URLs and shared-clip identification are recorded in
[assets/audio/SOURCES.md](assets/audio/SOURCES.md) and the CSV.

### Generated audio

UI clicks, hover feedback, answer feedback, purchase effects and result
tones are synthesised with the Web Audio API in `script/config.js`.
They have no separate audio file. Motor and deceleration clips loop;
door and horn clips are one-shot effects. Door closure blocks movement
until the closing clip finishes.

## 4. Icons and fonts

| Asset | Source | Licence / delivery |
| --- | --- | --- |
| 26 used PNG emoji icons, `assets/emoji/` | [OpenMoji](https://openmoji.org/), corresponding original SVG URLs in CSV | CC BY-SA 4.0; converted to 128 × 128 PNGs |
| General UI font | Browser-provided `sans-serif` | System font; no font file bundled |
| Departure-board font | Browser-provided `monospace` | System font; no font file bundled |

Emoji support menu actions, door/horn indicators, hints, answer feedback,
points, results and settings. Additional bundled icons from earlier versions
are excluded from the CSV.

## 5. Engine, content and tools

| Item | Location | Role / source |
| --- | --- | --- |
| KAPLAY.js | `script/lib/kaplay.js` | Locally bundled game engine; [KAPLAY](https://kaplayjs.com/), MIT |
| Main game code | `script/config.js`, `levels.js`, `simulator.js`, `game.js` | Original configuration, routes, questions, drawing, scenes and gameplay |
| Browser host | `index.html`, `style/main.css` | Original canvas host and page styling |
| Local server | `run.py` | Original Python static-server launcher |
| Question content | `script/levels.js` | Original 48-entry base bank plus 432 parameterised maths entries; history-based selection and shuffled answers |
| Train artwork tools | `tools/generate_art.py`, `tools/import_train_diagrams.py` | Pillow sprite generation and credited diagram cropping |
| Environment tool | `tools/generate_environment.py` | Rebuilds sky, landscape and track textures |
| Sound importer | `tools/import_audio.py` | Downloads the additional 375/465 sound sets |
| Asset-list tool | `tools/update_asset_list.py` | Refreshes CSV paths, sizes and dimensions for assets used in current scenes |

Original project content is identified as such; no blanket public licence
for all original code/art has been declared. Third-party components retain
their own licences.

## 6. Route research and design references

- [North Kent Line](https://en.wikipedia.org/wiki/North_Kent_Line): Greenwich corridor and station order.
- [Chatham Main Line](https://en.wikipedia.org/wiki/Chatham_Main_Line): Kent Coast corridor.
- [South Eastern Main Line](https://en.wikipedia.org/wiki/South_Eastern_Main_Line): Sevenoaks/Tonbridge corridor.
- [Paris Metro Simulator](https://parismetrosimulator.appspot.com/Metro.jsp?gwt-voices=html5): driving-presentation inspiration; no source code or artwork copied into this project.

Current distances are shortened gameplay distances and speed profiles are
game approximations. The playable routes retain real station names/order.

## 7. Legacy assets retained in the folder

- `assets/art/train_heritage.png` and `rail_car_cep.png`: removed from the playable fleet and asset registration.
- `assets/art/signal_lamp_red.png` and `signal_lamp_green.png`: retained artwork; route signal arrays are empty.
- `assets/art/steam.png`: legacy vapour effect; hidden during current electric-train gameplay.
- The first-person drawing routine remains in `script/simulator.js`, but gameplay no longer calls it.

## Maintaining this list

Run `python3 tools/update_asset_list.py` from the game folder after changing
assets. The CSV inventories used images, recordings and the engine. Unused
sprites, reference diagrams and development utilities are excluded. This
document additionally describes code-drawn assets, fonts, tools and references.
