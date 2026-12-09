# HTML Toys

Ulf's homepage (ulfbenjaminsson.com) plus a collection of small single-file web experiments.

## Layout

- `index.html`: the homepage. A full-screen ASCII-rendered eye (WebGL2) with an info card on top.
- `toys/<name>/index.html`: one folder per experiment. Each is a standalone toy, unrelated to the homepage unless stated.
- `README.md`: what's here. Add a row to the Contents table for every new toy.
- `IDEAS.md`: the private ideas backlog. Git-ignored on purpose: never commit it or copy its contents into committed files. Tick items off when they ship and add new ideas as they come up.

## Rules for every page

- **One self-contained HTML file.** Inline CSS and JS, no frameworks, no build step, no CDN dependencies. It must work when opened straight from disk.
- **Readable source.** People are invited to view source ("every good student checks the source"), so keep code tidy, name things well, and comment the clever bits.
- **Small.** Aim for well under 100 KB per page. Generate assets procedurally (noise, lineart, glyphs) instead of shipping images or sprites.
- **Respect `prefers-reduced-motion`**: tone down or drop flicker, shaking, spinning and idle animation.
- **Don't burn battery**: use `requestAnimationFrame` (pauses in hidden tabs), cap the device pixel ratio at 2, and keep per-frame work proportionate.
- **Degrade gracefully**: if WebGL2 or a sensor is missing, the page still shows its content.
- **Original work only.** Games and demos can be *in the style of* old arcade/home-computer genres, but never recreations of specific existing games, characters or art.

## Homepage specifics

- Rendering is two passes: pass 1 evaluates the scene once per character cell into a small texture (rgb colour, a brightness), pass 2 picks a glyph per cell from a density-sorted font atlas, using edge glyphs `- / | \` along strong gradients. New shapes are drawn as brightness in pass 1, so they become ASCII automatically.
- The eye's behaviour (saccades, blinks, poke, spin-out when circled, sleep) lives in `update()`; tuning constants are near the top of the behaviour section.
- The source comment at the top of `index.html` (the ASCII eye and "things to try" hints) is also printed to the console. Keep the hints in sync when adding easter eggs.
- The contact address is assembled in JS so it never appears in the HTML. Don't write it out anywhere in the source.
- The card is real HTML (not drawn on the canvas) for accessibility and SEO.

## Testing

Open the file in a browser (or the Claude browser pane). Check the console for shader errors, a desktop size and a phone size, and reduced motion. Device-motion features need HTTPS and a real phone.
