# Μαθαίνουμε την προπαίδεια (browser game)

Cowboy ducks fly across the screen, each with a number on a wooden plank. A sum like `6 × 7 = ?` is on the sign at the bottom: shoot the duck with the right answer. Runs entirely in the browser (MediaPipe Tasks Vision); the camera feed never leaves the computer and is never shown.

## Run (Windows, macOS, Linux)

Requires Node.js 20.19+ and Chrome or Edge.

```bash
cd web
npm install
npm run dev        # http://localhost:5173 (the first run downloads ~8 MB of models)
```

`npm run build` makes a static site in `dist/`; `npm test` runs the unit tests.

## How to shoot
Hold an **open palm** over the duck with the right answer, then **close it into a fist** (like grabbing the duck). The shot goes where the palm was just before it closed.

Other ways, for the teacher to enable in the settings (gear or `T`):

| Way | How |
|---|---|
| ⏱ Hold | Keep the hand over a duck for 0.3 s. By default only when the pupil stands too far for fingers to be seen (settings: far / always / never). |
| 🖱 Click | Mouse, for testing without a camera. |

Other controls: pause (`Space`), restart (`R`), skip (`N`), speed (`-` / `+`), sound (`M`), fullscreen (`F`). Choose one multiplication table or all of them, and the number of questions, on the start screen.

## Tuning the gesture
Press `D` in the game to see what the hand model reads for each hand: the pose (open / fist / other) and the finger extensions (index/middle/ring/pinky).

| What | Where |
|---|---|
| How open / closed counts | `CURLED_MAX`, `EXTENDED_MIN` in `src/gestures/geometry.js` |
| Open-to-fist timing | `FistTrigger` in `src/gestures/triggers.js` |
| Aim delay | `AIM_LAG_MS` in `src/input.js` |
| Hold time | `DWELL_S` in `src/game/play.js` |

## Code map
- `src/game/` question logic (`deck.js`) and the ducks (`play.js`).
- `src/gestures/` hand features and shoot triggers; `src/input.js` turns hands, the body pose and the mouse into pointers and shot events.
- `src/tracking/` MediaPipe hands, body pose and face (unchanged from the computer-vision project: far-away pupils, dim rooms).
- `src/ui/` ducks, cartoon avatar, Wild West scene, ΜΠΟΥΜ effects.
