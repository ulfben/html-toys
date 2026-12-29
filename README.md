# HTML Toys

My homepage and a collection of small web experiments. Every page is one self-contained HTML file: no build step, no dependencies. Open it, read it, copy it.

## Contents

| Page | What it is |
|---|---|
| [`index.html`](index.html) | The homepage: an ASCII-rendered eye that watches your cursor, with links on a card. |
| `toys/` | Standalone experiments, one folder each. |
| [Snail Mail](toys/snailmail.html) | Guide a snail to its destination by placing bombs and setting their fuses. |

### Homepage controls

- `Esc` or `Home`: hide/show the card (Esc first closes the terminal, clears what you typed, or leaves a transformation)
- `PageUp` / `PageDown`: bigger/smaller characters
- `~`: the terminal. Try `help`; commands also work typed straight onto the page, then Enter.
- Poke the eye. Circle it. Leave it alone for a while.
- Type anything: it appears under the eye, and the eye reads along.
- Type `debug` to see how it's drawn: the scene as one block of colour per character cell, before the glyphs.
- Link straight to a command: `#mordor`, `#say+hello+there`, `#color+ff8800;twin` (`+` is a space, `;` chains commands; `?cmd=mordor` works too).

## Snail Mail

### #thehumanpart

What I did, while an AI assistant wrote the code, tests and first drafts:

- Invented the core mechanic of moving a snail exclusively through carefully positioned and timed explosions.
- Designed the progression from simple pushes to airborne bomb-juggling.
- Defined the two-phase gameplay loop: planning and execution.
- Proposed deterministic, integer-based, fixed-timestep physics.
- Proposed separating level data from game logic to support a future built-in level editor.
- Designed the interaction requirements for mouse and touch, including unobstructed placement, precise fuse adjustment, draggable bomb cards, a minimap, two-finger panning and a recenter button.
- Requested a flexible implementation with replaceable artwork.
- Playtested the prototype and identified that timestamped flight paths risk making the puzzles too easy.
- Proposed golf-inspired scoring to reward solving levels with fewer bombs.
