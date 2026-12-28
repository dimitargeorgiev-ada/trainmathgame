# Train Math - Drive, Stop, Solve!

## Current controls and driving rules

- **F** or the **Fullscreen** button expands the game while keeping its aspect ratio.
- **Z / X** moves the exterior camera towards the rear or front by one car, even while driving. **W / Up** applies power; **S / Down** brakes.
- The HUD shows the current speed limit. It changes when the front of the train passes a speed board; the speed readout is red only when the displayed speed exceeds the limit.
- Routes have no red signals. Penalties can make the run score negative, but previously banked points are kept.
- Paid trains require confirmation before points are spent.

## Project documentation

- [Asset list](ASSET_LIST.md): artwork, sounds, fonts, code-drawn assets and source credits.
- [Asset inventory spreadsheet](ASSETS.csv): 50 assets used in the final game, with file paths, measured sizes, dimensions and licences.
- [Development log](DEV_LOG.md): implementation stages, feedback, revisions and recorded verification.

The development log records which older experiments were replaced. Some
historical sections further down this README describe superseded features.

## Fleet audio

Class 375 and Class 465 now have separate SCR Wiki acceleration, door-open,
door-close and horn clips. Class 465 uses its recorded deceleration loop;
Class 375 and 700 use distinct synthesised braking effects that fade with
speed and brake pressure. Train audio stops on pause, mute or leaving the route.
Class 375 uses related Electrostar substitutes; the 465 horn is SCR Wiki's
shared Class 380-named clip. Source details are in `assets/audio/SOURCES.md`.

## UK station architecture

Platforms now use brick faces with mortar courses, white coping slabs,
buff tactile paving and a setback yellow safety line. Major stations have
longer traditional canopies with scalloped cream valances and metal brackets;
smaller stations mix open platforms, lamps and glazed waiting shelters.
Furniture includes slatted benches, covered bins, picket boundary fencing,
platform-number signs, navy station-name boards, amber departure displays,
and Way out / Tickets signs. Numbered train stop boards remain at the
departure end. These are UK-inspired station illustrations rather than
exact reconstructions of the named station buildings.

## Shorter journeys and richer scenery

Station gaps now range from about 520 to 1,060 metres, retaining variation
without the long real-distance waits. Route distances are approximately
2.8 km (Greenwich), 4.5 km (Kent Coast), and 4.0 km (Sevenoaks).
Speed-section positions are mapped proportionally into each shortened leg.
Real station names and order are retained; displayed distances are gameplay
distances. This supersedes the earlier real-distance revision below.

Scenery now includes layered urban landmarks, shopfronts, street lamps,
parked cars and trees; coastal water, sailboats, beach huts and cottages;
and countryside fields, fences, farmhouses, trees and livestock. Structures
remain anchored to the ground verge with parallax for depth.

## Untimed, signal-free driving

Red-signal stops have been removed from all routes. There are no signal
warnings or signal penalties during play. The countdown and time-based score
bonus have also been removed; every player earns full station-task points,
regardless of previous Relaxed Mode settings. Routes finish after completing
the station tasks. The HUD now shows the next station instead of signals and
the timer. Three stars are awarded for completing a route without penalties.
This supersedes earlier timer and signal descriptions below.

## Distance and speed-profile revision

Routes now use approximate railway distances rather than compressed gaps:
Greenwich Line 9.1 km, Kent Coast 36.7 km, Sevenoaks Line 25.6 km.
Coastal distances through Birchington are derived from published station
mileages (Wikipedia station articles); remaining distances are rounded
railway-distance estimates. These are not surveyed route reproductions.

Speed limits are location-based game profiles, with slower departures,
urban sections and junction approaches, and faster open-line stretches:
Greenwich 20–60 mph, Kent Coast 25–75 mph, Sevenoaks 25–90 mph.
They are plausible approximations, not verified current Network Rail limits.
Upcoming speed changes are shown within 800 m, with trackside speed boards.
Timers allow 15 / 40 / 30 minutes respectively; question time is still paused.
Responsive acceleration and braking are preserved. Class 375 and 700 speed
caps are now 100 mph; Class 465 remains 75 mph.

This revision supersedes the older compressed-distance descriptions below.

## Current route and fleet update

Driving is **exterior-only**. The first-person view and C camera toggle have
been removed from gameplay. Z / X still move along the train while stopped
with the doors open.

**Class 465 Networker** is available free in the train shed, including for
existing saves. Its four-car set uses a Wikimedia side-elevation diagram by
WestRail642fan, with matching trailers and mirrored rear cab (CC BY-SA 4.0).
The train shed fits all four existing train options. Heritage art is unchanged.

Routes now follow real station order on Southeastern corridors:

- **Greenwich Line:** London Bridge, Deptford, Greenwich, Maze Hill,
  Westcombe Park, Charlton. Suggested train: Class 465.
- **Kent Coast:** Faversham, Whitstable, Chestfield & Swalecliffe, Herne Bay,
  Birchington-on-Sea, Westgate-on-Sea, Margate. Suggested train: Class 375.
- **Sevenoaks Line:** Orpington, Chelsfield, Knockholt, Dunton Green,
  Sevenoaks, Hildenborough, Tonbridge. Suggested train: Class 375.

These are compressed educational route sections, not exact timetables or
real distances. Existing route IDs retain saved unlocks and records. Train
choice remains flexible. Coastal and countryside scenery use appropriate
verges; the routes no longer show overhead catenary in third-rail territory.

References:
https://en.wikipedia.org/wiki/North_Kent_Line
https://en.wikipedia.org/wiki/Chatham_Main_Line
https://en.wikipedia.org/wiki/South_Eastern_Main_Line
https://commons.wikimedia.org/wiki/File:Southeastern_Class_465.png

## Railway Academy presentation update

### Driving response and recorded audio

Latest handling revision: acceleration and braking are deliberately more
responsive (Class 375 reaches roughly 32 mph in five seconds). Power builds
over 0.25 seconds, with quick brake application and release. This preserves
smooth movement while prioritising approachable educational gameplay.

Alignment fix: building foundations now join a continuous ground verge and
retaining wall. Exterior track uses a single side-elevation running rail,
with train wheel contact aligned to its rail head. The title-screen train
uses the same track height, and camera shifts move track, signals and
platforms together.

Exterior platforms are now sized to the selected formation, with canopy
modules, benches, station signs, coping and tactile paving. A numbered stop
board is positioned 65 screen pixels before the departure end and aligned
with the leading cab, rather than at the platform centre. Door opening uses
a forgiving 16-metre stopping tolerance. World scale accommodates eight-car
sets between stations. Consistent procedural architectural scenery replaces
the mismatched miniature world sprites during driving.

Traction now builds gradually, acceleration reduces at higher speeds,
brake pressure builds/releases over time, and coasting preserves momentum.
Route progress converts mph to metres per second. Route countdowns are
360 / 420 / 480 seconds to suit the more realistic driving pace.

Class 700 uses the four supplied SCR Wiki OGG clips for acceleration,
door opening/closing and horn, bundled in `assets/audio/`. Acceleration
fades when power is released; pause, mute and scene changes stop train audio.
Driving music is disabled. See `assets/audio/SOURCES.md` for source details.

### Metro-inspired driving and reference train artwork

City Loop now uses an underground cab environment with receding tunnel rings,
wall lights, cable runs, widening station approaches and a stop diagram.
This draws on the focused browser-driving presentation of
[Paris Metro Simulator](https://parismetrosimulator.appspot.com/Metro.jsp?gwt-voices=html5);
its code and artwork are not included. Other routes retain their outdoor cab.
Alternating station tasks now use passenger totals, carriage seating and
journey-time maths alongside the existing curriculum question bank.

The Class 375 uses the existing Wikimedia side-elevation crops. Class 700
now also uses actual side-elevation artwork rather than the short generated
approximation, preserving its cab profile, doors, windows and Thameslink
livery. Exterior sets have four cars for the 375/6 and eight for the 700/0,
including a mirrored rear driving car. Heritage artwork is unchanged.

**Artwork credit:** WestRail642fan, **CC BY-SA 4.0**; individual-car crops and
mirroring are adaptations under the same licence. See
`tools/reference/ATTRIBUTION.md` for source links and licence details.
Rebuild Class 700 crops with `python3 tools/import_train_diagrams.py`.
The full sprite generator also applies those crops; the first import needs
internet access, subsequent runs use the bundled source diagram.

The game now starts in a perspective **driver's cab** with a windscreen frame,
wiper, analogue speedometer, traction/brake display, door-interlock lamp and
next-station distance display. Press **C** to switch to the exterior view.
New locally generated atmospheric sky, wooded landscape and ballast textures
add depth, alongside lineside fencing, cable troughs and overhead equipment.
Menus use a restrained instrument-panel palette. This remains a stylised
browser prototype with compressed journeys, rather than a full 3D simulator.

Driving now has speed-dependent traction, a door interlock, and a separate
reverser: **W** applies power, **S** brakes to rest, **R** selects forward/reverse
while stopped, and **E** operates doors only while stationary. Stop within
**35 m** before a red signal and wait **1.2 seconds** for it to clear before
proceeding. Electric trains no longer produce decorative steam.

Educational station tasks retain the existing maths bank, shuffled answers,
hints, unlimited retries and paused question timer. Relaxed Mode is available
in Settings for driving without a countdown.

Rebuild the three new environment assets with
`python3 tools/generate_environment.py`. Cab rendering lives in
`script/simulator.js`; all new art is original procedural project artwork.

A playable Kaplay.js prototype built from the supplied **Train Math game concept document**, **12-frame storyboard** and the **Unit 14 Assignment B&C brief**. Target: 7-10 year olds, one player, PC browser, quick routes with a question gate at every station.

## Run it

```bash
cd "Train Math Game"
python3 run.py
```

Then open **http://localhost:8001**. Train Math uses port 8001 by default so it does not clash with Geometry Dash on port 8000. You can override it with `PORT=8002 python3 run.py` if needed. No build step, npm install or internet connection is needed - Kaplay, every OpenMoji icon and every custom sprite are included locally.

## Controls

| Input | Action |
| --- | --- |
| W / UP | Accelerate (hold) |
| S / DOWN | Brake to a standstill |
| R | Select forward / reverse while stopped; W applies power |
| C | Switch driver cab / exterior view |
| E | Open / close doors at a platform; open doors to trigger the question |
| H | Sound the two-tone horn |
| Z / X | Move the camera towards the rear / front |
| 1 - 4 or click a tile | Answer the station question (no timer) |
| ESC | Pause / resume |

## What is implemented (storyboard frames)

1. **Title screen** - busy city station, the selected train and its matching carriage, semi-realistic station art, PLAY / ROUTES / TRAINS / HOW TO PLAY / SETTINGS, top-five score board.
2. **Route select** - City Loop (open), Seaside Line (150 points), Countryside Express (400 points). Locked routes show their price.
3. **Train shed** - Southeastern Class 375 Electrostar (open), Thameslink Class 700 Desiro City (120 points), Heritage 4CEP (300 points); each train is drawn in its real operator livery and pulls matching carriages. Select or buy, then DEPART.
4. **Departure** - press E to open the doors, then W to pull away; full HUD (speed, limit, signals, clock, points, green progress bar).
5. **Cruising** - side-scrolling city, parallax skyline, speed lines from steam puffs, horn, camera movement, speed-limit penalties.
6. **Red signal** - warning board counts down the distance; stop within 35 m and wait for green, passing red costs 50 points.
7. **Platform approach** - stop-zone prompt, green zone marker, station name, overshoot / skip penalty and reverse to retry.
8. **Station question** - four large tiles, keys 1-4 or mouse, no timer, hint box, topic badge.
9. **Correct answer** - green tile, tick badge, +50 points, progress bar advances, doors close automatically.
10. **Wrong answer / retry** - red tile, gentle tone, hint and -10 points; the same question stays until solved.
11. **Countryside** - the skyline fades into hills, trees, fences and cows as the route progresses; calmer music layer.
12. **Route complete** - results panel with stars, score breakdown, banked points, next unlock and replay / menu buttons.

### Focus-group changes

- A first-play **tutorial** explains every control and rule (also available from the title screen).
- **Mixed topic mode** in Settings adds English, general knowledge and railway-fun questions alongside maths.
- Questions are picked from a bank of 48 and tracked in `localStorage`, so they do not repeat until the pool is exhausted; answer tiles are shuffled every time.
- **Relaxed Mode** removes the route clock for younger players (with a 75% score multiplier).

## How it meets the client brief

- **Emoji + custom art showcase** - 65 OpenMoji sprites remain in the HUD, answer badges, menu buttons, tutorial / result rows and hint icons. Trains, carriages, stations, signal lamps, passengers and scenery use 21 custom semi-realistic PNGs from `assets/art/`, so the world art is original rather than emoji. The flagship train is a faithful **Southeastern Class 375/6 Electrostar** in the refurbished "SE" livery, colour-sampled from the real unit (dark navy body, light-grey window band with dark windows, light-blue door edges, yellow cab front, operator wordmark, destination display and third-rail shoe gear); the Class 700 and Heritage 4CEP are likewise drawn in their real liveries, and each train pulls a matching carriage variant. Backgrounds and UI panels are code-drawn, and all wording is standard UI text.
- **Kaplay.js** - the game is rendered and driven by the bundled `script/lib/kaplay.js`.
- **Educational** - the station maths gates cover addition, subtraction, multiplication, division, shapes, time and area, with optional mixed topics.
- **Competitive / replay factor** - countdown clock, star ratings, score penalties and bonuses, a persistent top-five leaderboard, points economy and route / train unlocks.
- **Quick and easy** - one player, 100-150 second routes, five or six stops, large icon buttons and short instructions.
- **PC prototype** - plain HTML/CSS/JS served over `http://localhost`; no external requests at runtime.

## Assets and licences

See **ASSETS.csv** for the full list: file name, source URL, file size, pixel dimensions and licence for every asset. Emoji come from https://openmoji.org/ (CC BY-SA 4.0) as SVGs converted to 128x128 PNGs. The 21 world sprites in `assets/art/` are original project artwork generated locally by `tools/generate_art.py` using Pillow, with transparent RGBA backgrounds; run `python3 tools/generate_art.py` to rebuild the whole art set. They are semi-realistic illustrations (shading, panel lines and detailed bogies rather than flat cartoon shapes) that reference real UK rolling stock and station architecture without copying any copyrighted photograph, keeping the assignment's licence checklist clean. Kaplay.js is MIT licensed. Sounds are generated in code with the Web Audio API, so there are no sound-file assets. Fonts are the browser / Kaplay defaults.

## Files

- `index.html` - canvas host and script order.
- `style/main.css` - page framing around the 1280x720 game canvas.
- `script/config.js` - emoji and custom-art maps, save data, colours, constants and Web Audio synth.
- `script/levels.js` - three routes, three trains and the question bank.
- `script/game.js` - Kaplay scenes, scrolling world, driving rules, question overlay and menus.
- `assets/emoji/` - 65 OpenMoji UI icons and badges.
- `assets/art/` - 21 generated semi-realistic world sprites: three trains (`train_commuter` = Southeastern Class 375, `train_highspeed` = Class 700, `train_heritage` = 4CEP), four carriage variants (`rail_car`, `rail_car_se`, `rail_car_700`, `rail_car_cep`), station, signals, scenery and passengers.
- `tools/generate_art.py` - Pillow script that rebuilds every custom sprite.
- `run.py` - local static server (honours the `PORT` environment variable).
- `ASSETS.csv` - asset list for the assignment evidence checklist.
# trainmathgame
