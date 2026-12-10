# Train Math — Development Log

A simple record of additions and changes. Early stages are reconstructed
from the storyboard and project files, rather than dated development notes.

## Early development

### Step 1 — Project setup
- Created the HTML page, game canvas and CSS.
- Added KAPLAY, JavaScript files and a local Python server.
- Set up saving progress in the browser.

### Step 2 — First assets
- Added train, station, scenery and OpenMoji graphics.
- Added basic generated sounds and music.

### Step 3 — Driving
- Added acceleration, braking, doors and horn controls.
- Added scrolling scenery, station stops and a speed display.
- Added pause and camera controls.

### Step 4 — Maths questions
- Added four-choice questions at stations.
- Added hints, retries and correct/wrong feedback.
- Awarded points for correct answers.

### Step 5 — First complete prototype
- Added menus, three fictional routes and train selection.
- Added unlocks, saved scores, stars and results.
- Included a tutorial, red signals and a route timer.

## Later improvements

### Step 6 — Review
- Reviewed the first playable game and identified improvements.

### Step 7 — Railway visuals
- Added detailed sky, hills and track textures.
- Improved the interface colours and reduced train bouncing.
- Tried a first-person cab view.

### Step 8 — Train artwork
- Used Wikimedia train diagrams for more accurate proportions.
- Added matching carriages and rear-facing cabs.
- Added metro-inspired tunnel details to the experimental cab.

### Step 9 — Class 700 sounds
- Added supplied motor, door and horn recordings.
- Stopped train sounds on pause, mute and scene changes.
- Removed driving music so the train could be heard clearly.

### Step 10 — Movement
- Tried slower, more realistic handling.
- Increased acceleration and braking after feedback.
- Corrected speed-to-distance calculations.

### Step 11 — Platforms and alignment
- Made platforms fit the full train.
- Moved stop boards near the platform end.
- Grounded buildings and aligned the wheels with the rail.
- Fixed camera alignment.

### Step 12 — Class 465 and routes
- Added the Class 465 Networker.
- Added Greenwich, Kent Coast and Sevenoaks route sections.
- Used real station names and order.
- Removed first-person driving and overhead wires.

### Step 13 — Distances and scenery
- Added location-based speed limits and speed boards.
- Tried longer distances, then shortened journeys after feedback.
- Added shops, cars, trees, beach huts, boats and farm scenery.

### Step 14 — Remove time pressure
- Removed red-signal stops and the countdown timer.
- Removed time bonuses and reduced-score relaxed mode.
- Added the next station to the HUD.

### Step 15 — UK stations
- Added brick platforms, tactile paving and yellow safety lines.
- Added canopies, shelters, benches, bins and lamps.
- Added station signs, platform numbers and departure boards.
- Fixed objects extending past platform ends.
- Centred sign text and shortened station-name boards.
- Made Class 700 boards say “Thameslink service”.

### Step 16 — Remove heritage train
- Removed the Heritage 4CEP from train selection.
- Switched older heritage selections to the Class 375.

### Step 17 — Question variety
- Added 432 maths questions to the original 48-entry bank.
- Removed the repeating station-question sequence.
- Saved question history and shuffled answer choices.

### Step 18 — Fleet sounds and doors
- Added Class 375 and Class 465 sound sets.
- Looped movement sounds and added quieter coasting audio.
- Added Class 465 braking audio.
- Blocked movement until the door-closing sound finishes.
- Kept “Doors closing...” visible until closure finishes.

### Step 19 — Fonts
- Changed the general interface to sans-serif.
- Kept departure boards in monospace.

## Checks completed during development

- Checked JavaScript syntax and browser gameplay.
- Checked train selection, routes, acceleration and braking.
- Checked platform boundaries at different camera positions.
- Checked 100 non-repeating questions per difficulty.
- Checked sound playback, stopping and the door interlock.

## Current game

- Three trains: Class 375, Class 700 and Class 465.
- Three shortened Southeastern-inspired routes.
- Exterior driving, UK-style stations and varied maths tasks.
- No timer or red-signal stops.

## Follow-up work

- Review station layouts visually in a desktop browser.
- Check sound-loop quality and volume balance.
- See `ASSET_LIST.md` and `assets/audio/SOURCES.md` for credits and sound-source details.
