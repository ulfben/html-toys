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
- **Small.** Aim for well under 100 KB per page (the homepage is exempt: it holds a game now). Generate assets procedurally (noise, lineart, glyphs) instead of shipping images or sprites.
- **Respect `prefers-reduced-motion`**: tone down or drop flicker, shaking, spinning and idle animation.
- **Don't burn battery**: use `requestAnimationFrame` (pauses in hidden tabs), cap the device pixel ratio at 2, and keep per-frame work proportionate.
- **Degrade gracefully**: if WebGL2 or a sensor is missing, the page still shows its content.
- **Original work only.** Games and demos can be *in the style of* old arcade/home-computer genres, but never recreations of specific existing games, characters or art.

## Homepage specifics

- Rendering is two passes: pass 1 evaluates the scene once per character cell into a small texture (rgb colour, a brightness), pass 2 picks a glyph per cell from a density-sorted font atlas, using edge glyphs `- / | \` along strong gradients. New shapes are drawn as brightness in pass 1, so they become ASCII automatically.
- The main script opens with "How this page works" (the frame pipeline and the words used throughout), then numbered sections: 1 setup, 2 atlas, 3 shaders, 4 GL, 5 text layer, 6 coordinates and palettes, 7 events and gestures, 8 reflexes, 9 body, 10 behaviour, 11 codes and console API, 12 messages, 13 typing, 14 copying, 15 wink and twin, 16 transformations, 17 dream, 18 render loop, 19 terminal, 20 links, 21 card and keys, 22 the disk and its secrets (the game). Keep new code in the section it belongs to, and keep the overview and the cross-references ("section 13") true when sections move.
- The source is meant to be read by students: comments say what and why, not how; tuning numbers live in named tables near the top of their section. Comments starting with "Try this" point at safe things to tinker with; add them beside new tuning knobs.
- How features plug in, so the code stays flat instead of growing `if` chains:
  - **Gestures** are small objects in `GESTURES` with `sample(pointer)` / `tick(dt)`; they only `bus.emit()` named events (`circled`, `poke`, `input`, ...).
  - **Touch**: the `touch` gesture emits `swipe` (an arrow), `tap` and `longpress`. Swipes and taps feed the cheat buffer as `↑↓←→` and `•`, so codes work on phones; a long press on the background opens the terminal, ready to type (with a finger, the focus waits for the finger to lift, since phones only raise the keyboard in answer to a touch). The terminal has no buttons on purpose: everything is typed, so nothing is given away.
  - **Behaviour** subscribes with `bus.on()` and changes the eye's `reflex`es (annoyance and dizziness, 0..1 and fading on their own, see `FADE`, plus `startle(t)` for a moment's jolt) or its body state `body`. There is no general mood system on purpose: add a reflex only when it changes something you can see.
  - **`face()`** turns reflexes and the body into the lid opening; the pupil and gaze read them too.
  - **Text layer**: `text.put()` / `text.putAt()` draw real letters in the grid; it is cleared every frame (immediate mode), so features write each frame what they want shown. `say()` makes a fading caption.
  - **Cheat codes**: add an entry to `CHEATS` (`'word': () => ...`). Plain words fire when the word is finished (space, Enter or a short pause), so they don't trigger inside longer words; sequences with arrows `↑ ↓ ← →` or taps `•` fire instantly (`feedKey`).
  - **Typing** (section 13, `line`): whatever is typed on the page appears under the eye while the eye reads along; a finished code word winks the line away, and the line is a terminal too: Enter runs any terminal command through `runFromLine` (section 19), which opens the terminal only when the command has output (`help`, `whoami`; `terminal`/`cmd`/`console` just open it). Every printable key is typing: page shortcuts use keys that never type (Esc, Home, PageUp/PageDown). On phones a hidden field (`sayIn`) brings up the keyboard; it reports through `input` events (phone keyboards send "Unidentified" keys), diffed into `lineKey`, and while it has focus `resize()` centres the eye in the `visualViewport`.
  - **Console API**: `window.eye` (`eye.help()`), for curious visitors and for testing without waiting. `eye.debug()` (or typing `debug`) shows pass 1 raw, one block per cell, with the text layer still on top.
  - **Terminal** (section 19): `~` or `§` opens it, and it takes the focus whenever it opens on a keyboard device. Keys typed into it don't count as `input`, so the eye can sleep or dream behind it. Add a command to `COMMANDS` (`name: arg => 'output'`), and to `HELP` if visitors should be told about it (`less`, `more` and `cd` work but aren't listed); any `CHEATS` word also works as a command. Tab completes commands and paths (`complete()`), but only what `help` and `ls` would show right now, so it can't give secrets away. There is no current folder on purpose: `cd` just answers. `source` (or `cat index.html`) opens the page's own source as text in a new tab. Output longer than `PRINT.lines` scrolls in line by line over `PRINT.secs` (`print()` queues it). `reset` puts everything back; `exit`, `quit` and `close` close it.
  - **Secrets** (section 22): the game, built on the long-lived branch `game/secrets`. A command that returns `new Guarded(text)` prints text the eye covers up while it watches and that comes back word by word while it is `distracted()`. Shut eyes (asleep, squeezed) freeze the ink and lock `secrets/`, so `sleep` is not a way around it. All files and folders are data in the `DISK` table (`text`, `open`, `guarded`, `averse`, `hidden`, `when`, `shut`, `say`, `lock`, `ask`; folders pass their settings on to what's inside): new content is a data change, and only a new kind of puzzle needs code. A `when` condition is a function in `WHEN`. A `lock` makes the first command that needs the folder ask a question (`knock`), and the next terminal line is its `answer`; An `averse` text is the reverse of a guarded one: its words are dots until the eye has seen them (`readTogether`), and finishing it sets `befriended`, after which nothing is guarded or locked. `hidden` files are left out of `ls`, and their names surface in the sleep words (section 12). `reset` locks every door and ends the friendship. Don't spell out solutions in comments, the README or commit messages.
  - **Links** (section 20, `runLinked`): `#command+args;command` in the URL (or `?cmd=`) runs on load and on `hashchange`. A one-line output is said, a longer one opens the terminal, and a linked transformation doesn't time out.
  - **Transformations** (section 16): alternative scenes in `FS_SCENE` (`hal()`, `mordor()`, `sheikah()`), picked by `uAlt` and dissolved in per cell by `uAltMix`. Add one by writing a scene function, a branch in `main()` and an entry in `MODES`. The dream (section 17) is one too: boids simulated in JS and passed in as `uBoid[]`.
  - **Messages** (section 12): iris phrases and words that surface while asleep. Ctrl+C copies the eye as text (section 14, `asciiSnapshot()` reads back the scene texture).
  - **Keys**: one `keydown` handler (section 21) routes every key; its comment lists the order of the rules. Esc undoes the nearest thing (terminal, typed line, transformation) and otherwise toggles the card; Home toggles the card; PageUp/PageDown zoom. The `card` and `zoom` commands do the same from the terminal.
- The source comment at the top of `index.html` (the ASCII eye and "things to try" hints) is also printed to the console. Keep the hints in sync when adding easter eggs.
- The contact address is assembled in JS so it never appears in the HTML. Don't write it out anywhere in the source.
- The card is real HTML (not drawn on the canvas) for accessibility and SEO.

## Testing

Open the file in a browser (or the Claude browser pane). Use `window.eye` to trigger states instead of waiting (`eye.sleep()`, `eye.spin()`, `eye.iris('text')`). Note: a hidden browser pane pauses `requestAnimationFrame`, so frames only render when a screenshot is taken; time-based tests there are unreliable, and the eye starts nodding off after four minutes without input (`SLEEP.after`). Check the console for shader errors, a desktop size and a phone size, and reduced motion. Device-motion features need HTTPS and a real phone.
