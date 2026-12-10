# The Museum of Impossible Objects — second edition

Eight rooms of things that cannot exist, and a way out that never ends.
Every exhibit is computed live in your browser: no images, no video, no libraries.

**To visit:** open `index.html`. It is one self-contained file, so double-clicking it works.
It needs a browser with WebGL2 (any current Chrome, Edge, Firefox or Safari).

## The rooms

| | Room | What is impossible about it |
|---|---|---|
| I | **The Tribar** | A raymarched plaster Penrose triangle. It only closes from where you stand, and the lamp sits with you, so its shadow closes too. Drag to step aside and watch the gap open. |
| II | **A Cube Turning a Corner You Don't Have** | Live 4D rotation of the hypercube, 16-cell, 24-cell and 600-cell, projected 4D → 3D → 2D. |
| III | **The Bottle With No Inside** | A glass Klein bottle. A firefly walks one lap and comes home on the other side of the glass. |
| IV | **Bigger on the Inside** | A one-metre steel frame on a plinth. Each face opens onto a different, much larger world: a colonnade, a night sea, a snowfield, a ringed planet, a bottomless well. |
| V | **Infinity, Folded Into a Saucer** | A blue-and-white porcelain dish painted with a hyperbolic tiling. Every tile is the same size. Drag to walk; the rim never gets closer. |
| VI | **The Painting of This Room** | A Droste picture that contains itself forever. The *Spiral* setting applies Escher's Print Gallery twist. |
| VII | **The Still Life That Moves** | A peripheral-drift illusion. It is drawn once; a counter proves nothing is redrawn. |
| VIII | **A Colour That Isn't There** | An afterimage instrument. Stare at a negative for 20 seconds and a grey photograph turns into a sunset. Also: stygian blue, darker than black. |
| Exit | **Penrose stairs** | Sixteen steps, all of them up, back to the bottom. Visitors climb them forever. |

## How it is built

- `src/`: the source.
  - `css/museum.css`: one stylesheet.
  - `js/core.js`: shared WebGL and pointer helpers.
  - `js/rooms/*.js`: one file per exhibit.
  - `js/main.js`: lazy start-up, one animation clock, adaptive resolution.
- `tools/build.py`: folds `src/` into the single root `index.html`. Run `python3 tools/build.py` after editing `src/`.
- `archive/freebuff/`: the first edition of the museum, kept as it was.

Rooms start just before you scroll to them and pause when they are off screen.
Heavy shaders lower their own resolution if frames run slow.
With *reduce motion* set, everything slows down or holds still.
