# Into the Picture

A 3D jigsaw game for children of about 5 to 8. Solve the picture, it comes alive, and the camera flies into it.
Two journeys, eight worlds:

1. Sunny Meadow, Mushroom Forest, Coral Reef, Candy Peaks, Sky Islands (unlocked one by one)
2. Rhyme Town, Turbo Track, Jungle Dash (all open from the start)

## Play

    npm start        # then open http://localhost:5173

No build step and no downloads: three.js is in `vendor/`, and every model, texture and sound is made in code.

- Drag pieces onto the board. They snap in when close, and never need turning.
- 12, 24 or 40 pieces, chosen on the start screen.
- Eye button: show the picture more strongly. Bulb: help with one piece. House: back to the start.
- Tap animals and things during the flight, they react. Until the first tap, a cartoon hand shows how.
- Pip, a little puzzle piece, hides in every flight. His icon wiggles while he is in view; finding him puts a badge on that world.
- Progress, including a half-finished puzzle, is kept in the browser.

**Dev shortcut:** open the game with `#dev` at the end of the address. A lightning button solves the puzzle, or skips
ahead in a flight; every world is open and saved progress is left alone.
The slider sets the flight speed (0.5 to 4, normally 1.25) and is remembered on that device; tap the number to reset it.
The default is `SPEED` in `src/main.js`.

## Where things are

| Path | What |
|---|---|
| `src/main.js` | game flow, input, frame loop |
| `src/puzzle/` | cutting the pieces, the board, dragging and snapping |
| `src/engine/` | rendering, per-world light and fog, the smooth camera rail |
| `src/kit.js` | shared modelling kit |
| `src/worlds/` | the eight worlds; `WORLD_GUIDE.md` explains how to add one |
| `src/audio.js` | all music and sounds |

## Checking changes

    npm install && npx playwright install chromium
    node tools/shot.mjs meadow strip      # look at a flight as a contact sheet (more modes in the file)
    node tools/shot.mjs meadow check      # draw calls, triangles, camera comfort, collisions
    node tools/flows.mjs                  # puzzle edge cases: wrong drops, touch, resume, rotation, seamless opening
    node tools/play.mjs 40 1 1280 800     # plays a round with a real mouse, screenshots at each step
    node tools/journey.mjs                # first journey in a real window, times every frame (`5 7` for the second)

## Pictures

Each visit to a world stops at another moment of its flight, and that view becomes the puzzle.
The moments are listed in `STOPS` in `src/main.js`; `node tools/views.mjs meadow` checks every one of a world.

## Pip

`src/friend.js` is his model and behaviour, `src/spots.js` his hiding places (another one on each visit).
`node tools/spots.mjs find|show <world>` looks for new places and draws them; `node tools/friend.mjs meadow` plays the search.
`node tools/friend.mjs phone meadow` does the same by touch on an upright phone; `node tools/narrow.mjs` lists how long he is in view on each screen shape.
