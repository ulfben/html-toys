# HTML Toys

My homepage and a collection of small web experiments. Every page is one self-contained HTML file: no build step, no dependencies. Open it, read it, copy it.

## Contents

| Page | What it is |
|---|---|
| [`index.html`](https://ulfben.github.io/html-toys/) | The homepage: an ASCII-rendered eye that watches your cursor, with links on a card. |
| `toys/` | Standalone experiments, one folder each. |
| [Snail Mail](https://ulfben.github.io/html-toys/toys/snailmail.html) | Guide a snail to its destination by placing bombs and setting their fuses. |

### Homepage controls

- `Esc` or `Home`: hide/show the card (Esc first closes the terminal, clears what you typed, or leaves a transformation)
- `PageUp` / `PageDown`: bigger/smaller characters
- `~`: the terminal. Try `help`; commands also work typed straight onto the page, then Enter.
- Poke the eye. Circle it. Leave it alone for a while.
- Type anything: it appears under the eye, and the eye reads along.
- Type `debug` to see how it's drawn: the scene as one block of colour per character cell, before the glyphs.
- Link straight to a command: `#mordor`, `#say+hello+there`, `#color+ff8800;twin` (`+` is a space, `;` chains commands; `?cmd=mordor` works too).
