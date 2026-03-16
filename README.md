# Drafting Montreal

This piece turns BIXI trip records into a living map of motion across Montreal. Each bike trip becomes a moving particle that travels from its start station to its end station, while faint route traces build up a collective traffic memory over time.

## Data Source

Input file: `bixi_trips.csv`

The sketch uses these columns:
- `STARTSTATIONLATITUDE`
- `STARTSTATIONLONGITUDE`
- `ENDSTATIONLATITUDE`
- `ENDSTATIONLONGITUDE`
- `STARTSTATIONNAME`
- `ENDSTATIONNAME`
- `STARTTIMEMS`
- `ENDTIMEMS`

## How Data Is Transposed Into Visual Art

### 1. Load and filter valid trips
In `preload()`, the CSV is loaded with headers.

In `setup()`, every row is checked. A row is kept only if all four coordinates (start lat/lon and end lat/lon) are valid numbers. This removes broken records before drawing.

### 2. Build geographic bounds from real trip data
As valid rows are collected, the sketch tracks:
- minimum and maximum latitude
- minimum and maximum longitude

This creates a custom geographic bounding box for the exact dataset being visualized.

Then 5 percent padding is added to all sides, so stations and lines do not sit directly on the canvas edge.

### 3. Project coordinates to canvas space
Each trip endpoint is projected from lat/lon into pixel coordinates with p5 `map()`:
- longitude maps to X from left to right
- latitude maps to Y from bottom to top (inverted to match map orientation)

This turns geographic data into drawable points in an 800 x 800 visual field.

### 4. Extract unique stations for interaction
A station map is built from start and end station names. Each unique name stores one projected position.

These station points are later used for hover tooltips, which reveal station names and highlight the nearest station to the cursor.

### 5. Convert each trip into an animation object
Every valid row is converted into a queue item with:
- start location
- end location
- trip duration (`ENDTIMEMS - STARTTIMEMS`)

The queue is shuffled, so the animation does not replay CSV order. This creates a more organic, non-linear composition.

### 6. Time duration becomes motion speed
When a `BixiTrip` is created:
- short durations map to faster movement
- long durations map to slower movement

The speed mapping is clamped between 1 and 30 minutes of trip time.
If duration is missing or invalid, a fallback speed is used.

This means temporal data is translated into kinetic behavior.

### 7. Draw layered traces and moving riders
Each frame:
- the background is repainted with alpha, producing a fading trail effect
- completed particles are removed
- up to 5 new trips are added, with a cap of 100 active trips

Each active trip draws:
- a faint full route line (path memory)
- tiny station endpoints (network nodes)
- a bright moving dot (current rider position)

Together, these layers create a hybrid of map, traffic flow, and temporal drawing.

## Interaction Layer

On hover, the nearest station within a small radius is detected.
If found, the sketch draws:
- a tooltip with station name
- a highlighted station marker

This adds a readable data label layer on top of the abstract motion.
