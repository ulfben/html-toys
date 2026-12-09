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
- The main script is split into numbered sections (setup, atlas, shaders, GL, text layer, coordinates, events and gestures, mood, body, behaviour, cheats and console API, render loop, card). Keep new code in the section it belongs to.
- How features plug in, so the code stays flat instead of growing `if` chains:
  - **Gestures** are small objects in `GESTURES` with `sample(pointer)` / `tick(dt)`; they only `bus.emit()` named events (`circled`, `poke`, `input`, ...).
  - **Touch**: the `touch` gesture emits `swipe` (an arrow), `tap` and `longpress`. Swipes and taps feed the cheat buffer as `↑↓←→` and `•`, so codes work on phones; a long press on the background opens the terminal as a button menu (`CHIPS`) without focusing the input.
  - **Behaviour** subscribes with `bus.on()` and changes `mood` (feelings 0..1 that fade on their own, see `MOOD_FADE`) or the eye's body state `E`.
  - **`face()`** turns moods into the lid opening; the pupil and gaze read moods too.
  - **Text layer**: `text.put()` / `text.putAt()` draw real letters in the grid; it is cleared every frame (immediate mode), so features write each frame what they want shown. `say()` makes a fading caption.
  - **Cheat codes**: add an entry to `CHEATS` (`'word': () => ...`). Plain words fire when the word is finished (space, Enter or a short pause), so they don't trigger inside longer words; sequences with arrows `↑ ↓ ← →` or taps `•` fire instantly (`feedKey`).
  - **Typing** (section 12, `line`): whatever is typed on the page appears under the eye while the eye reads along; a finished code word winks the line away, and Enter runs the commands in `LINE_COMMANDS`. Space, `[` and `]` are shortcuts only while nothing is being typed. On phones a hidden field (`sayIn`) brings up the keyboard; it reports through `input` events (phone keyboards send "Unidentified" keys), diffed into `lineKey`, and while it has focus `resize()` centres the eye in the `visualViewport`.
  - **Console API**: `window.eye` (`eye.help()`), for curious visitors and for testing without waiting.
  - **Terminal** (section 16): `~` or `§` opens it. Add a command to `COMMANDS` (`name: arg => 'output'`); any `CHEATS` word also works as a command.
  - **Links** (section 16, `runLinked`): `#command+args;command` in the URL (or `?cmd=`) runs on load and on `hashchange`. A one-line output is said, a longer one opens the terminal, and a linked transformation doesn't time out.
  - **Transformations** (section 13): alternative scenes in `FS_SCENE` (`hal()`, `mordor()`, `sheikah()`), picked by `uAlt` and dissolved in per cell by `uAltMix`. Add one by writing a scene function, a branch in `main()` and an entry in `MODES`. The dream (section 14) is one too: boids simulated in JS and passed in as `uBoid[]`.
  - **Messages** (section 12): iris phrases, words that surface while asleep, the `ulf` charset, and Ctrl+C copying the eye as text (`asciiSnapshot()` reads back the scene texture).
- The source comment at the top of `index.html` (the ASCII eye and "things to try" hints) is also printed to the console. Keep the hints in sync when adding easter eggs.
- The contact address is assembled in JS so it never appears in the HTML. Don't write it out anywhere in the source.
- The card is real HTML (not drawn on the canvas) for accessibility and SEO.

## Testing

Open the file in a browser (or the Claude browser pane). Use `window.eye` to trigger states instead of waiting (`eye.sleep()`, `eye.spin()`, `eye.iris('text')`). Note: a hidden browser pane pauses `requestAnimationFrame`, so frames only render when a screenshot is taken; time-based tests there are unreliable, and the eye falls asleep after 25 s without input. Check the console for shader errors, a desktop size and a phone size, and reduced motion. Device-motion features need HTTPS and a real phone.
