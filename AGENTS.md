# AGENTS.md — Beago Cirius tiny static site

Personal blog. Static HTML built by shell + Python, no framework, no bundler.

## Commands

```bash
./build.sh            # regenerate public/ (requires: sh + python3)
./formatter.sh        # gate: prettier --check on HTML sources, sh -n on shell/page.meta/sync-readme.sh, AST parse of md.py + smarten.py + slashlinks.py
./formatter.sh --write  # prettier --write, then rebuild
./sync-readme.sh      # re-vendor the ofxhost README into content/ofxhost/body.md, then rebuild
./serve-local.sh [port] # preview public/ (default 8000)
```

Always run `./formatter.sh` and `./build.sh` after touching content, templates,
`build.sh`, `md.py`, `smarten.py`, or `slashlinks.py`. Both must exit 0.

## Layout (source of truth)

- `content/<path>/page.meta` — shell vars sourced by `build.sh` (`TITLE_FULL`,
  `PLAIN_TITLE`, `DESCRIPTION`, `CANONICAL`, `OG_TYPE`, `LANG`, `LOCALE`,
  `DATE`, `SITEMAP`, `BODY_CLASS`). Must stay valid `sh` (`sh -n` is gated).
  `BODY_CLASS` becomes `<body class="...">`: `front` for `/`, `gallery` for
  `/photography` and `/typesettings`, `tabs` for `/articles`. `front` and
  `gallery` lift the narrow reading
  measure (see CSS layout notes).
- `content/<path>/body.html` — inner `<main>` fragment (no `<main>` tags).
- `content/<path>/body.md` — alternative body source: Markdown, rendered to
  HTML by `md.py` and then smartened like `body.html`. A page has one body,
  either `.html` or `.md`. Supported subset: ATX headings (with slug ids),
  paragraphs, lists, tables, fenced code, blockquotes, rules, raw HTML blocks;
  inline code, images, links, strong, emphasis. `/ofxhost/` uses this: its body
  is a copy of the ofxhost repo README, kept current by `./sync-readme.sh`,
  which downloads `README.md` and `docs/logo.png` (to
  `content/media/images/ofxhost-logo.png`), rewrites the logo path and
  repo-relative links, and ends with `./build.sh`. Run it when the README
  changes, then commit `body.md`. `build.sh` itself never touches the network,
  so the cron build stays deterministic. Do not hand-edit a generated
  `body.md`; it carries an HTML comment that marks it as generated.
- `content/media/`, `content/*.{png,ico,svg,txt,webmanifest}` — copied verbatim.
- Section pages: `/projects/` is the general home for software. `/ofxhost/`
  keeps its own URL and is listed from `/projects/`; the rail shows Projects and
  marks it current on `/ofxhost/` via `data-also`. It was NOT moved to
  `/projects/ofxhost/`: the deploy does not reload Caddy, so a redirect would
  never apply and the old URL would break.
- `content/projects/sensor-hmi/` — project 02, a dashboard that plots live
  Android sensor data. The page is prose only: description, two screenshots,
  setup steps, protocol, and limits. The tool itself is a vendored single-file
  app at `content/media/sensor-hmi/index.html` (see the hosted-tool section
  below), linked from the page's `.launch` row and from the `02` card on
  `/projects/`.
- `content/media/sensor-hmi/index.html` — the Sensor HMI app: one self-contained
  HTML file (inline CSS and JS, no CDN, no build step), copied verbatim to
  `public/media/sensor-hmi/` by the media copy. Never run it through
  `smarten.py` or `slashlinks.py`; it is not a page body. `formatter.sh` excludes
  it from prettier (see below). Its source of truth is this file in the repo;
  edits are made here, then `./build.sh`.
- `content/projects/pong/` — a 3D ping pong game whose paddle is the phone. Page
  is prose only (controls, connect steps, protocol, game notes, limits, credit),
  with two screenshots and a `.launch` row. The game is
  `content/media/pong/index.html`, also a single self-contained file, linked
  from the page. See the hosted-game section below for its rules.
- Sensor Pong is deliberately UNLISTED: `SITEMAP=0` in its `page.meta`, and
  `/projects/` carries no card for it. The page and the app are still deployed
  and reachable at `/projects/pong/`, because pushing to `main` builds every
  `content/` directory. "Publish" here can only mean listed, never absent.
  Nothing links to it, so a crawler cannot reach it. Publish it later by adding
  a card to `content/projects/body.html` (numbers are not reused: Sensor Pong is
  `03`) and a paragraph under Notes, then setting `SITEMAP=1`.
- `content/media/pong/index.html` — the Sensor Pong app: one file, three.js r128
  inlined, no CDN and no build step, copied verbatim to `public/media/pong/`.
  Same exclusions as the Sensor HMI app. It must stay a single file: the page
  offers `download="sensor-pong.html"`, which saves one file, and the app has to
  keep working when it is opened from disk (that is the Firefox and Safari
  workaround for the `ws://` block).
- `templates/statusbar.html`, `rail.html`, `keybar.html` — the device shell:
  status bar (mark, site name, live clock), the section rail, and the key bar
  (keyboard hints, font + theme switchers, copyright). `build.sh` fills the
  rail foot with the issue stamp (`YYYY.MM`, from `date -u`) and the section
  count read from `rail.html`.
- Article images: full files in `content/media/images/`, 800px thumbs in
  `content/media/images/thumbnail/` (see `_thumbnail.sh`, magick `800x800>`),
  embedded as `figure > a[href=full] > img[src=thumb + alt] + figcaption > p`
  (cf. `content/photography/body.html`). Captions are styled globally (smaller
  type, tight under the image); `class="aside"` opts a figure into the small
  floated text-flow treatment (alternating sides by default; `aside-left` /
  `aside-right` force a side, headings clear). Only vendor
  PD/CC0, or CC BY(-SA) with author + license credited in the caption.
- CV, two copies that must stay in sync: `content/cv/body.html` (the readable
  `/cv` page, with inline links to each tool) and
  `content/media/typst/cv_aaron_murniadi.typ` (the ATS PDF linked from `/cv` and
  `/typesettings`). Edit both in the same change. The `.typ` file is the one
  recruiters parse, so keep it a single column: no side-by-side `grid`
  headings, no tables, no text in images, and the contact block on its own
  lines. Bullets lead with the outcome and the verb, and the number, then the
  method; dates use `Mon YYYY`.
- `templates/font-switcher.html`, `theme-switcher.html`,
  `size-switcher.html` — the three reading controls, injected by `build.sh`
  into the key bar's `.keybar-meta` row (font, size, theme), the same order as
  the `/settings/` panel.
- `templates/410.html`, `style.css`, `prism.css/js` — copied verbatim.
- `templates/fonts/*.woff2` — copied to `public/fonts/` (license `.txt` files
  in that dir are NOT copied; they are attribution carriers, keep them).
- `md.py` — stdin→stdout Markdown→HTML filter, applied to `body.md` only.
- `smarten.py` — stdin→stdout HTML filter, applied to every page body.
- `slashlinks.py` — stdin→stdout HTML filter, applied to every assembled page
  and to `410.html`; adds the trailing slash to internal page links (see the
  URL form section below).
- `public/` — build output. NEVER edit, never format, never commit.
- `mockups/` — local design mocks, git-ignored, never built or deployed. A
  tabbed harness (`mockups/index.html`) that loads four alternative layouts
  plus a copy of the built home page in an iframe, with viewport and theme
  controls. Run `mockups/serve.sh [port]` (default 8004); it symlinks
  `public/fonts`, `public/media`, and `public/style.css` at its web root.

## Typography pipeline (quotes)

- In `body.html` prose, write plain straight `'` for single quotes/apostrophes.
  The build smartens them to `‘`/`’` via `smarten.py`.
- `smarten.py` transforms text nodes only: tags, attributes, entities, comments
  pass through byte-identical; text inside `<pre>/<code>/<script>/<style>` is
  skipped so code samples keep straight quotes.
- Double quotes are HAND-SET as `&ldquo;`/`&rdquo;` in sources (no automation).
- Do NOT hand-place `‘`/`’` in `body.html` prose (exception: authentic glyphs
  inside `<code>`, e.g. PDF extracts — leave those alone).
- `page.meta` values are copied verbatim (no smartening) AND cannot contain
  straight `'` (single-quoted shell syntax). Use entities or curly chars there.

## URL form (trailing slash)

Every page is a directory: Caddy answers `/posts/` with 200 and 308-redirects
`/posts` to it. The canonical form is therefore the trailing-slash URL, and four
things must all use it, or Google files the page as "Page with redirect" and
only a fraction of the site gets indexed:

- `<link rel="canonical">` and `og:url` — `build.sh` runs `page_url()` on
  `CANONICAL`, so `page.meta` stores the slashless form and the output gets the
  slash. Never store a trailing slash in `page.meta` (the root `/` is fine).
- `public/sitemap.xml` `<loc>` — same `page_url()` call.
- Internal links (`href="/..."` in `rail.html`, `body.html`) —
  written slashless in source; `slashlinks.py` adds the slash at build time for
  any target whose last segment has no dot (assets keep their extension).
  `templates/410.html` goes through the same filter.
- `Caddyfile` — do not change the directory behaviour without changing the
  other three.

## Deployment

The server (`~/server/blog` on `aaron` behind `tailscale funnel`) runs
`~/server/blog-update.sh` from cron every 5 minutes: `git pull --ff-only` then
`sh ./build.sh`. It does **not** reload Caddy, so a `Caddyfile` change in this
repo is pulled but never applied. `.ts.net` is the only public origin; Funnel
proxies `https://aaron.beago-cirius.ts.net/` to `127.0.0.1:8002`.

## Font system

- Dropdown lives in `templates/font-switcher.html` (injected into the key
  bar's `.keybar-meta` row by `build.sh`, after the keyboard hints; + mirrored
  markup in `templates/410.html`). It only reaches `--reading`: the chrome
  (rail, status bar, metadata rows) is mono and sans, so the switcher never
  moves the interface.
- The full-size control lives on `/settings/` (`content/settings/body.html`).
  That page ships a one-option placeholder select with `data-setting="font"`;
  `templates/site.js` clones the option list from the key bar select, so the
  17 families are written once per page, never twice. The same applies to the
  theme select.
- Scope: the UI sans-serifs that professional interfaces use, all SIL Open Font
  License and all vendored — Inter, IBM Plex Sans, Roboto, Open Sans, Lato,
  Source Sans 3, Noto Sans, Work Sans, Public Sans, Fira Sans, Manrope, DM
  Sans, Plus Jakarta Sans, Geist, Figtree, Instrument Sans, Atkinson
  Hyperlegible. NO system font is offered as an option, and no book serif is
  left in the dropdown (the earlier CTAN/TeX set was retired on request).
- Site default reading face is Atkinson Hyperlegible (`--reading`,
  `"Atkinson Hyperlegible", system-ui, sans-serif`) — the "Default (Atkinson
  Hyperlegible)" option sets no `data-font` attribute. It was chosen as the
  default because the prose is long and its letterforms stay distinct at small
  sizes. Inter is still in the list; it is no longer the fallback.
- Every place that names the default must agree: the `--reading` token, the
  first `<option>` text in `templates/font-switcher.html`,
  `content/settings/body.html`, and the mirrored block in `templates/410.html`.
- Headings use `font-family: inherit`, NOT a token, so they follow whatever face
  the switcher has set on `body`. Do not put `var(--display)` back on an `h1`-`h6`
  rule: the dropdown would stop moving the titles. This applies to
  `main > h1`, `main h2`, `main h5`, `main h6`, `.standfirst h1`, and
  `.empty h2`. Heading sizes, weights, and letter-spacing stay as they are.
- `main h3` and `main h4` are deliberate exceptions: they are uppercase section
  labels in `--sans` (system UI face), not titles, and they stay put when the
  reading face changes.
- `--display` (`"Baskervald X", Georgia, serif`) now survives only for the
  editorial serif in `blockquote p` and `.card-name`. Baskervald X is NOT in the
  dropdown; its `@font-face` blocks sit in `style.css` section 3 next to the
  switcher faces. Declare it as `"Baskervald X"` (with the space) or it silently
  falls back to Georgia — that mismatch existed once and was fixed.
- Vendoring is scripted. `templates/fonts/vendor-ui-fonts.py` is a manual tool
  (needs network; never called by `build.sh`, which must stay offline):
  - `python3 templates/fonts/vendor-ui-fonts.py` downloads the upstream TTFs
    from the `google/fonts` repo, instances variable sources to 400/700 (pin
    `wdth` to 100, `opsz` to 14 where present), subsets, and writes
    `<slug>-{400,700}[-italic].woff2` + `OFL-<slug>.txt`.
  - `python3 templates/fonts/vendor-ui-fonts.py --css` prints the `@font-face`
    blocks and the `html[data-font]` switches for `style.css` section 3. The
    CSS is generated, not hand-written.
  - Subset range: ASCII, Latin-1, Latin Extended-A/B, basic Greek (the
    philosophy articles quote Greek words), general punctuation, arrows,
    currency. Emoji and box-drawing are deliberately out: they fall back to the
    system and belong to the mono face anyway.
- Adding a font requires ALL of these (they must stay in sync):
  1. A `FAMILIES` entry in `vendor-ui-fonts.py` (slug, display name, upstream
     directory, roman/italic source files, pinned axes), then run the script.
  2. The generated block pasted into `templates/style.css` section 3 via
     `--css`.
  3. `<option value="<slug>">` in BOTH `font-switcher.html` and `410.html`
     (the `/settings/` select needs nothing: `site.js` clones those options).
  4. The slug in the `FONTS` array in `templates/site.js` — the only
     allowlist, shared by every page. A stored value outside it is purged and
     falls back to default.
- Known gap (documented in the CSS comment, do not "fix" by synthesis):
  Manrope has no italic upstream, so `<em>` is browser-synthesized. Every other
  family ships a real 400/700 italic pair.
- `build.sh` clears `public/fonts/` before copying. The server builds in place,
  so without that a retired family would linger in the deploy forever.
- `formatter.sh` AST-parses `vendor-ui-fonts.py` and byte-compiles nothing else;
  keep it stdlib + fontTools.

## Theme switcher (dark/light)

- Dropdown lives in `templates/theme-switcher.html` (injected into the key
  bar's `.keybar-meta` row by `build.sh`, right after the font switcher; +
  mirrored markup in `templates/410.html`; + the full-size control on
  `/settings/`). All of them carry `data-setting="theme"` and are bound by
  `templates/site.js`, which keeps every copy in sync.
- Writes/reads `localStorage` key `site-theme`; stored value is applied to the
  `data-theme` attribute on `<html>` plus `style.colorScheme` (so native
  controls, scrollbars, and form fields match). The `<head>` inline script in
  `build.sh`/`410.html` applies the stored value before paint (no flash); the
  binding itself lives in `templates/site.js`.
- Every colour is a token on `:root` (`--paper`, `--ink`, `--muted`,
  `--rule`, `--accent`). The dark theme is one token swap at the bottom of
  `templates/style.css` (`html[data-theme="dark"]`), so no rule below the tokens
  may hardcode a colour. Keep the palette consistent (`#16130f` paper,
  `#ece5d9` ink, `#e08a5b` accent).
- The selected value is allowlisted too (`THEMES` in `site.js`); the list only
  ever holds `light`/`dark`, so the guard never fires, but no invalid value can
  reach the `data-theme` attribute.
- Syntax highlighting is the one exception to the token rule. `prism.css` is
  the vendored light theme; `prism-okaidia.css` is Prism's official Okaidia
  dark theme (v1.30.0, MIT) with two changes: every selector is prefixed with
  `html[data-theme="dark"]` so it applies to the dark surface only, and the
  type/box declarations are dropped so section 9 of `templates/style.css` keeps
  owning code typography and spacing. Both files load after the sheet; the
  prefix outranks the light theme regardless of order. To update the theme,
  download `themes/prism-okaidia.min.css` from cdnjs, prefix each selector,
  drop every declaration except `color`, `background`, `background-color`,
  `text-shadow`, `font-style`, `font-weight`, `opacity`, `text-decoration`, and
  `cursor`, and refresh the header comment.
- The Typst grammar in `prism.css` emits a few token classes Okaidia does not
  cover (`label`, `reference`, `escaped`, `math .operator`, `raw`). They keep
  their light-theme teal, so the bottom of `templates/style.css` gives those
  five a light variant for dark mode. Any new Typst token class needs the same.

## Text size presets (smaller / normal / bigger)

- Third reading preference, next to font and theme. Control lives in
  `templates/size-switcher.html` (injected into the key bar by `build.sh`,
  between the font and theme switchers; mirrored markup in `templates/410.html`; full-size control
  on `/settings/`). All copies carry `data-setting="size"` and are bound by
  `templates/site.js`, which also clones the option list from the key bar.
- `localStorage` key `site-size`, attribute `data-size` on `<html>`. Values are
  `small`, `normal`, `big`. `normal` is the absence of the attribute, so the CSS
  only describes the two ends: `html[data-size="small"] { font-size: 93.75% }`
  and `html[data-size="big"] { font-size: 112.5% }` (15px, 16px, 18px).
- Presets scale the ROOT font size, so everything declared in rem grows
  together: prose, headings, and `--measure`. Characters per line therefore stay
  the same. The chrome is declared in px, so the rail, status bar, and key bar
  keep their size and the layout does not reflow. Percentages, not px, so a
  browser-level default size still applies.
- The `<head>` inline script in `build.sh`/`410.html` applies the stored value
  before paint, so a returning reader never sees a reflow. Keep that script and
  the `site.js` binding in sync: the script only reads, it never writes.
- A stored value outside `SIZES` is purged and falls back to `normal`, same as
  the font allowlist. `[data-reset-settings]` clears all three keys.

## CSS layout notes

- The interface is a fixed device shell, not a scrolling document. `.device` is
  a three-row grid capped at `1680px`: `.statusbar`, `.shell`, `.keybar`.
  `body` is `overflow: hidden` and the pane `<main>` is the only scroller, so
  the chrome never moves. `.shell` is `240px | 1fr`; below `900px` the rail
  turns into a horizontal strip above the pane and the key bar is hidden
  entirely (`display: none`), leaving the pane the full height; the reading
  controls are then reached through `/settings/`.
- Prose stops at `--measure` (`42rem`) and stays left-aligned inside the pane,
  which is by design: the wide right margin is the design's silent column.
  `main` carries the pad and the read column is capped per child, not on
  `main`. `body.front` (`/`) and `body.gallery` lift the per-child cap;
  gallery pages re-cap prose blocks to `--measure`, so pictures grow and text
  does not.
- Status bar: mark, site name (`Beago *Cirius*`, links to `/`), byline, a
  "Site nominal" dot, the build stamp, and a live clock. The clock is the only
  scripted part (`site.js`); without JS it shows `00:00:00`.
- Rail: numbered sections `01`–`09`, then `00 Settings` last, separated by a
  stronger rule (`.nav-item--utility`) because it is a utility, not a content
  section. The active link is marked by `aria-current="page"` from
  `templates/site.js` (exact match on `/`, prefix match below it, so a post
  under `/posts/` marks Posts). A `.rail-foot` prints the issue stamp, the
  section count, and a static label.
- Each rail link carries `data-key`, which owns its keyboard shortcut. `01`–`09`
  map to `1`–`9`, and Settings maps `0` to itself. Numbering and shortcut
  order are therefore independent: adding a section does not renumber the
  shortcuts of the others, and `0` reaches Settings even though it sits last.
- Key bar: keyboard hints left (`1`-`9` sections, `/` find, arrows move, `Esc`
  clear), font + theme switchers and the copyright right. Below `900px` (the
  mobile layout) the whole bar is hidden, along with the keyboard guide, since
  there is no physical keyboard to explain; the reading controls stay reachable
  on `/settings/`.
- Front page only: `.standfirst` is a two-column grid (title left, intro copy
  right with a rule between), then one `.section-head` + `ul.cards` grid: one
  tile per section, in rail order — CV, Articles, Photography, Posts, Recaps,
  Summaries, Projects, Typesettings. Each `a.card` is a whole clickable tile
  carrying the same `NN` as its rail row, the section name, a one-line note, and
  an arrow. The grid is `auto-fit` on a `14rem` minimum with
  `grid-auto-rows: 1fr`, so eight tiles fill two even rows of four and no row is
  ragged. Keep card notes short enough to wrap to two lines at `234px`; a third
  line is allowed but it steals air from the other tiles. The front page carries
  no recent-post or recent-article list and no project list, and no extra
  pointer line to `/projects/` (the Projects tile covers it). Those lists were
  removed on request.
  `.standfirst` collapses to one column below `1000px`; the rail becomes a
  horizontal strip below `900px`; `.statusbar` drops the build stamp and adds
  tighter padding below `40rem`.
- The headshot is `img.portrait` inside `.standfirst-intro`, above the `h1`.
  Source lives outside the repo (`~/Downloads/profile.png`); the committed asset
  is `content/media/images/profile.webp`, a 512x512 square crop (12 KB) so it
  stays sharp up to a 256px box at 2x. Regenerate with:
  `magick ~/Downloads/profile.png -resize '512x512^' -gravity center -extent 512x512 -strip -quality 82 -define webp:method=6 content/media/images/profile.webp`
  The box is `clamp(8.5rem, 20vw, 11rem)` square, masked to a circle
  (`border-radius: 50%`) inside a hairline frame; a square source means the mask
  costs no crop. `.standfirst-intro` is `text-align: center`, so the greeting
  centers under the circle; the circle itself is centered by
  `margin-inline: auto` because `text-align` does not move a block-level image.
  `width` and `height` attributes are set so the grid does not shift while it
  loads.
- `/projects/` uses the same `ul.cards` grid as the front page, one tile per
  project (`01` OfxHost at present). `ul.projects` and its rules are gone.
- `/recaps/` uses `ul.cards` too, with one tile per year. `.card--year` drops
  the number column and puts the year in the name slot, set in mono with
  tabular figures.
- Date-index listings (`<li><time>date</time> <a>title</a></li>`, e.g.
  `/posts`, `/articles`, `/summaries`) use the `main li:has(> time)` grid rules:
  the date is a fixed `92px` no-wrap tabular-nums column so wrapped titles stay
  in their own column. Rows bleed to `calc(-1 * var(--pad))` so their rule spans
  the full pane. Below `40rem` the date column narrows to `68px`; below `28rem`
  it stacks above the title.
- The filter console and empty state are injected by `templates/site.js` on any
  page that has a `main ul:has(> li > time)` list (so `/posts`, `/articles`,
  `/summaries`, `/recaps`). On a tabbed page it filters every list in every
  panel, not just the dated ones, and it mounts under the tab bar rather than
  wrapping the first list, so it stays visible while tabs switch. Filtering
  matches `textContent` of each row, so it needs no index and no server. The
  console bleeds with the rows.

## Parent-page tabs

- Opt in per page with `BODY_CLASS='tabs'` in `page.meta` (`/articles/` is the
  only one today). `site.js` then turns each `h2` group of the pane into a tab:
  the heading plus everything up to the next `h2` becomes a `role="tabpanel"`,
  and a `role="tablist"` bar is appended right after the intro copy.
- Article bodies must NOT opt in. Their own `h2` sections (Daftar Isi, Daftar
  Pustaka, and so on) stay as headings.
- The `h2` is kept in the DOM with `.sr-only` so the document outline and the
  `#anchor` still work; the panel is labelled by its tab. A load-time hash that
  names a heading id activates that tab.
- Tabs follow the ARIA tab pattern: `aria-selected`, roving `tabindex`,
  `ArrowLeft`/`ArrowRight` wrap, `Home`/`End` jump. Clicking a tab does not move
  focus into the panel.
- The bar is `max-width: none` and bleeds to the pane edge. `.tabpanel` is
  uncapped so date rows still bleed; only its text blocks are capped to
  `--measure`. Do not cap the panel itself or the rows shift left.
- With a filter active, a tab whose panel has no visible row hides itself and
  the first tab with results takes over; clearing the filter restores the bar.

## Settings page (`/settings/`)

`content/settings/page.meta` + `body.html`, `SITEMAP=0` (a utility page, not an
article). It carries the three full-size controls in a `.panel`: a bordered block
with `.panel-head` / `.spec` / `.panel-foot` bars, in the same instrument style
as the reference design's trace readout. `.spec > div` is the `92px` label
column plus the control and its explanation.

The font select starts with one placeholder option so the page degrades to a
real control without JavaScript; `site.js` replaces that list with a clone of the
key bar's options. Never write the 17 family names into this file. The size and
theme lists are short and written out, which is also fine: `shareOptions` treats
the first select with more than one option as the source either way.

## Interface script (`templates/site.js`)

One file, no dependencies, `<script defer>`. Copied verbatim to `public/`. Seven
independent jobs, each a no-op when its markup is absent, so pages still work
with JavaScript off:

- Mark the current rail section (`aria-current="page"`, exact match on `/`,
  prefix match below it, plus any extra path listed in the link's `data-also` —
  `/projects/` owns `/ofxhost/` that way, so OfxHost still lights up Projects
  after it moved under it).
- Tick `#clock` in the status bar once per second.
- Build the parent-page tabs (`body.tabs`), see above.
- Build and wire the filter console on date-index pages (`/` = focus, `Enter` =
  jump to the first row, readout `NN / NN`, clear button, empty state).
- Bind every `[data-setting="font"]` and `[data-setting="theme"]` select (key
  bar, `/settings/`, `410.html`) to one implementation, so all copies stay in
  sync. Also owns `[data-reset-settings]`, which clears both stored keys.
- Keyboard: `0`-`9` navigate to a section by `data-key` (modifier keys ignored,
  so `Cmd`/`Ctrl` shortcuts still work), `/` focuses the filter, and all four
  arrows move focus to the nearest link or button in that direction: rail,
  dated rows, card grids, launch rows, and any set of controls. Fields keep
  their native arrow keys. A tab bar handles `←`/`→` itself and the spatial
  pass stands down when the event is already `defaultPrevented`. With nothing
  focused, arrows enter the visible rows, else the card and launch links, else
  the rail. `Esc` clears the filter then blurs.
- First-visit keyboard guide: `startKeyboardGuide()` builds a native `<dialog>`
  that lists `0`–`9`, `/`, arrows, `Tab`, and `Esc`. It exists only in JS,
  never in the page source, so crawlers and no-JS readers get the plain
  document with no overlay and no hidden copy. Closing (button, backdrop, or
  `Esc`) writes `localStorage["site-keyboard-guide-v1"]`, so it appears once per
  device. The keydown handler stands down while any `dialog[open]` exists, and
  the dialog guards `Esc`/`Tab` natively. Narrow viewports (`max-width:
  900px`, the mobile layout breakpoint) skip the guide entirely:
  no dialog, and no storage flag written, so a later desktop first visit still
  sees it. Styles live in `style.css` section 12b and use tokens only; the
  backdrop colour is `--scrim`.

`formatter.sh` runs `node --check templates/site.js` when node exists. The
deploy host does not need node.
- Tables use the `main table` rules (`border-collapse`, thin `--rule` borders,
  top-aligned padded cells, `0.92rem`).
- Figure images get a `1px solid var(--rule)` frame, `max-height: 90dvh` with
  `width: auto` / `max-width: 100%` so aspect ratio is preserved. `main figure`
  is `display: table` with `figcaption` as `table-caption` so caption width
  matches the image, not the column. `.aside*` figures float from `44rem` up;
  headings `clear: both`.
- The `--border`, `--text`, `--header-bg`, and `--heading-font-family` aliases
  existed only for the inline `<style>` block of `content/fujipes/body.html`.
  That page is deleted, and the aliases went with it. If you reintroduce a page
  with its own palette, add the aliases back rather than duplicating colours.

## Article rewrite workflow (repeatable)

First applied to `content/articles/2019-06-11-pertanyaan-pertanyaan-metafisika/`.
Reuse for other long texts.

- Prose: natural flowing Indonesian, one idea developed per paragraph (never
  choppy one-sentence-per-line style). NO em dashes anywhere, literal `—` or
  `&mdash;` — use commas, periods, colons, semicolons, or parentheses instead.
  The count must be 0 afterwards.
- Structure: one article = one chapter. `h1` = chapter title (when retitling,
  update `TITLE_FULL`, `PLAIN_TITLE`, `DESCRIPTION` in `page.meta` too, but
  keep `CANONICAL` stable so URLs never break). Sections are unnumbered
  topical `h2`s with `id`s plus `h3` subsections, fronted by a `Daftar Isi`
  `h2` + `ol` of anchor links (Daftar Pustaka included). Exam-style Q&A
  headings are rewritten as descriptive headings; question headings with no
  body are deleted (zero content loss).
- Quotations are frozen: never edit or translate `<blockquote>` blocks or
  original-language quotations/terms. Verify afterwards with a
  whitespace-normalized `<blockquote>` old-vs-new comparison (must report
  identical).
- Facts: verify risky claims (page numbers, ordinals, Greek terms, doctrinal
  attributions) via web search, then cite ORIGINAL BOOKS, never websites:
  append an `h2#daftar-pustaka` "Daftar Pustaka" — a `ul` of book entries
  (author, title, editor/translator, publisher, year), each annotated with the
  cited sections and which part of the article they support. Fix what
  verification disproves (unattested terms are removed, not footnoted); keep
  hedges the original already had (e.g. "selalu dianggap").
- Tables: `thead`+`tbody`, `scope="col"`/`"row"`, no presentational attributes
  (`cellspacing`, `cellpadding`, `width`, `valign`), no spacer rows, straight
  `"` in cells → `&ldquo;`/`&rdquo;`. Cells crammed with numbered sub-items
  are split into clean two/three-column tables.
- After any rewrite: `./formatter.sh` (+ `--write` if needed) and `./build.sh`
  must exit 0; re-run the em-dash count and the blockquote-identity check.

## Hosted tool page (Sensor HMI, `/projects/sensor-hmi/`)

The page is prose; the tool is `content/media/sensor-hmi/index.html`, a single
self-contained app served from `/media/sensor-hmi/index.html` by plain
`file_server`. No Caddy change is needed and none would apply (the deploy never
reloads Caddy).

- The app uses the site design system: the same palette, mono/sans faces, and
instrument-panel treatment as `templates/style.css`. It is a separate
full-screen document (no rail, no key bar), opened from the `.launch` row; do
not try to embed it in a page body. The token block in the app's `:root` and
`html[data-theme="dark"]` is a copy, not a link, because the single-file
download must keep working from `file://` with no network: keep it in step with
`templates/style.css`. The head script applies `localStorage["site-theme"]`
before paint, and with no stored value the app is light like the site. Canvas
charts and the three.js scene read the same CSS custom properties once at load
(`C` in the app script), so palette changes belong in the token block, not in
the drawing code. Above 900 px it needs real width; below that it is the
responsive layout described in the app notes.
- The app ships three.js r128 (MIT) inline, right above its own script, so the
single-file promise survives: the page still works from `file://` with no
network. That is the only vendored library here and it is 604 KB of the 707 KB
file. It was fetched once from `unpkg.com/three@0.128.0/build/three.min.js`.
Do not move it to a sibling file: `download="sensor-hmi.html"` would then save a
page without the 3D view. To update it, replace that script block whole and bump
the comment above it.
- `.launch` (style.css, next to `.panel`) is the bordered link row that opens the
tool and downloads a copy. `download="sensor-hmi.html"` works because the link
is same-origin.
- Sheets in `content/media/images/` are theme pairs: `sensor-hmi-motion.webp`
and `sensor-hmi-attitude.webp` for light, `-dark.webp` for dark (1600x900,
rendered from the app at a live state), with 1400 px thumbs in `thumbnail/`.
The page carries both anchors per figure, `.shot-light` and `.shot-dark`;
`style.css` section 11 hides the one that does not match `data-theme`, so a
`<picture>` element cannot do the swap (the theme is a stored attribute, not a
media query). Both crops keep their own `alt` and full-size `href`. The 1400 px
thumb is a deliberate exception to the 800 px article rule: these are dense UI
screenshots, and at 800 px the panel text is unreadable. Regenerate by loading
the app with `?host=...&port=...` (or on simulated data), closing the setup
window, and capturing at 1600x900 once with `site-theme` cleared and once with
`site-theme=dark`; a stale stored theme is otherwise baked into the sheet. On
macOS `sips` reads WebP but cannot write it; use ImageMagick or Pillow to
encode.
- The app reads the SensorServer WebSocket (`ws://HOST:PORT/sensor/connect?type=`)
and needs no HTTP call: `AndServer` sends no CORS header and answers preflight
with 403, so the sensor catalog is embedded in the app. The optional HTTP server
on port 9090 belongs to the phone app; the page never fetches it.
- Mixed content is load-bearing here. The page is served over HTTPS and the
stream is plain `ws://`. Chrome and Edge currently allow it with a console
warning; Firefox and Safari block it. Verified in Chrome 157 against a live
server on the LAN: from `https://` the page streams, and the console shows only
`Mixed Content ... deprecated` warnings. The app therefore starts on simulated
data (labelled `DEMO`), shows a notice with a `Save a copy` download when a
socket fails from a secure origin, and points to the saved copy: a file opened
from disk has no such block. Keep that behaviour if you refactor.
- A silent phone is a separate failure and looks identical. SensorServer on
Android pauses when the app leaves the foreground or the screen locks: the TCP
port still accepts, but the WebSocket handshake never gets an answer. The app
then logs `TIMEOUT` after its 4 s open timer and falls back to the simulator.
Measured once for about 5 minutes against 192.168.1.2:8080 while plain TCP
`nc -z` still reported the port open. Do not read a `DEMO` badge as a page bug
before checking the phone. When a target is set and every channel has failed at
least once, `linkState()` reports `NO LINK` over `DEMO` (the simulator starts on
the first failure, so `DEMO` alone would hide the real condition). Keep both
words: `DEMO` means no target, `NO LINK` means the target is silent.
- The app is responsive. Above 900 px it is the fixed 100vh instrument grid;
below that the document scrolls, cards stack in one column, the header goes to
state-on-top plus a 2x2 metric grid, the tab bar turns sticky in two columns, and
`.chartbox` / `.wirebox` switch from `flex: 1` to fixed heights (170/230 px, then
150/200 px under 520 px), because a chart inside an auto-height card collapses to
its `min-height`. The 12-column span classes collapse by breakpoint (1100 px and
900 px), so a new card keeps working on a phone.
- Page 05, Axes, is the three.js view: a phone model with the Android device
axes glued to it (X cyan `--sx`, Y blue `--sy`, Z yellow `--sz`, the same colours
as the chart traces). `activeTypes()` special-cases page 5 to the rotation
vector, `setPage(5)` initialises the scene lazily, and `drawView3d()` is called
from the existing rAF loop, so the model costs nothing while another page shows.
Two transforms combine: `fix` maps the Android world (x east, y north, z up) to
the three world (y up), and `pose` presents an upright phone facing the camera —
without `pose` the sensor identity pose reads as a flat phone, where the Y axis
foreshortens to a stub. The arrows set `depthTest: false` so all three stay
visible through the translucent shell. `.scene` is fixed-height on mobile
(300 px, 260 px under 520 px) for the same reason as `.chartbox`.
- Setup steps live in two places that must agree: the app's own setup window
(`#help`, opened on first visit via `localStorage["sensor-hmi-guide-v1"]` and
from the header and page 04 buttons) and the page's `Connect a phone` section.
Change both together.
- A link may carry `?host=192.168.1.7&port=8080`; the app then connects on load
instead of starting the simulator.

## Hosted game page (Sensor Pong, `/projects/pong/`)

Same shape as the Sensor HMI page: prose on a `/projects/` page, the app in
`content/media/pong/index.html`, no Caddy change. The app is one file, 656 KB,
of which 603 KB is three.js r128 inlined above the game script. To update the
library, replace that script block whole, from
`unpkg.com/three@0.128.0/build/three.min.js`; it is the last build that still
ships a classic (non-module) global build, and the app must not use ES modules
because a `file://` page cannot import them. There is no sibling `.js` file: the
download link would then save a page without its renderer.

- Control is one axis by request: the paddle only slides left and right, and
  nothing rotates. The phone runs SensorServer, and the app opens
  `ws://HOST:8080/sensor/connect?type=android.sensor.rotation_vector`. `values`
  is a quaternion plus a heading. The pose at Calibrate is stored, the relative
  rotation is read with a `YXZ` Euler, and only its roll (the axis out of the
  screen) drives the paddle. Turning the phone or leaning it forward must not
  move the paddle: verified by sending pure yaw and pure pitch quaternions and
  reading the paddle position back. `Reverse steer` flips the sign because the
  direction depends on how the phone is held.
- An earlier build had a 3-axis paddle: roll angled the blade, pitch added fade.
  Do not bring it back without solving two problems that build hit. First, the
  face normal is the plain +z axis, so a rotation about Z spins the face in its
  own plane and deflects nothing; only a rotation about Y or X changes the
  normal. Second, a 2-axis controller cannot set height, so the paddle has to
  cover the whole ball arc: it is 0.38 wide and 0.60 tall, centred at y 0.32,
  and the return arc is tuned so the ball crosses the opponent's plane between
  y 0.1 and 0.6. Shorten the paddle or raise the arc and balls pass over it.
- Aiming now comes from `PADDLE_SPIN`: the paddle's sideways speed at the
  moment of contact is added to the return, so a still paddle returns straight
  and a moving one angles the ball. Each paddle tracks its own previous x
  (`prevPaddle`, `prevAiPaddle`). Using one variable for both gave the opponent
  a spin it never earned and made the match one-sided in testing.
- Sensor rate is about 10 Hz on an Android phone, not 100 Hz. The mapping
  predicts 90 ms ahead from the smoothed angular velocity, bounded to 0.35 rad
  per sample and 12 rad/s, and `dt` is clamped to 5 ms minimum: two samples in
  the same millisecond would otherwise divide by zero and push NaN into the
  paddle. Do not remove those clamps.
- A socket can stay open while the phone sends nothing, because Android pauses
  sensors for a backgrounded app. The link card shows `STALE` after two silent
  seconds and returns to `STREAMING` when samples resume. Keep both words
  distinct from `OFFLINE` (no socket) and `RETRYING` (reconnect pending).
- Physics rules that are load-bearing and were each found by measurement:
  a paddle may only strike a ball travelling toward it (without that gate the
  ball stays inside the blade box for several substeps and the hit fires
  repeatedly); the net reacts to a plane crossing, not to proximity (else the
  ball stalls in the band); a net bounce returns at 1.2 u/s minimum; a ball
  under 0.7 u/s for 1.2 s is reset. Gravity is 3.4 and the table restitution is
  0.78, chosen so the ball flies rather than rolls.
- Balance: the opponent moves at 1.6 u/s toward the predicted landing point and
  carries an aim error that grows with the rally; the ball speeds up to 2.1x
  with the rally. Both exist to end long exchanges: with equal speed and a wide
  paddle, both sides cover the whole table and no point is ever scored. A match
  is seven points, then the score resets.
- Modes: `Keys`, `Phone`, `Auto`. `Auto` is the landing demo and uses the same
  paddle code path with its own drift error, so the page is never a static
  table. Keys and pointer work without a phone, which matters because the phone
  is optional on a public page.
- Serving belongs to the player. `resetBall()` sets `serveAt` only in Auto mode;
  in Keys and Phone mode the ball waits at the near end until Space, a canvas
  click, or (Phone) a tilt past 0.10 rad. Do not put the timed auto-serve back:
  it made the first ball leave while the reader was still on the setup window.
  `#prompt` is the persistent hint that says what the game waits for; `#banner`
  is separate and only for events that fade.
- Zeroing: the first sample after connect sets the neutral pose, so a tilt in
  progress at that moment becomes "level" and offsets the paddle. The fix sits
  at the other end: while the ball waits and the phone reports the same roll for
  900 ms, the game re-zeroes, so a bad baseline heals instead of pinning the
  paddle to an edge. It never fires mid-rally. An earlier build auto-calibrated
  on a 700 ms timer after the socket opened, which captured a pose mid-tilt and
  threw the paddle to one side; do not reintroduce a timed calibration.
- Setup steps live in the app's own setup window (`#guide`, opened on first
  visit via `localStorage["sensor-pong-guide-v1"]`) and in the page's
  `Connect the phone` section. Change both together.
- Sheets are `pong-play.webp` and `pong-guide.webp` (1600x1000, captured from a
  live rally with a real score and the ball in frame) with 800 px thumbs.
  Regenerate by loading the app, choosing `Auto`, waiting for a rally, freezing
  with `__pong.state.paused = true`, and capturing. `window.__pong` exposes
  `state`, `camera()`, `paddle()`, `ball()`, `velocity()`, `quat()`,
  `calibrate()`, `serve()`, `setMode()`, and `reset()` for that loop.

## Verification checklist (after font/layout/build changes)

- `./formatter.sh` and `./build.sh` exit 0.
- If inline JS changed: `node --check` the extracted `<script>` from both
  `public/index.html` and `public/410.html`. `templates/site.js` is checked by
  `formatter.sh`, but run `node --check` on it directly if node is not on PATH
  for the formatter.
- If a tabbed page changed: load it and confirm the tab count, that exactly one
  panel is visible, that a dated row inside a panel still bleeds to the pane
  edge (its `left` equals the pane's `main` `left`), that the console sits
  between the bar and the panels, and that typing in the filter hides the tab
  whose panel empties.
- If the rail changed: `/ofxhost/` must still mark `Projects` current, and every
  `data-key` must be unique across the rail.
- Layout smoke test after a chrome change: load `public/index.html`,
  `public/posts/index.html`, a post page, and `public/410.html` and confirm the
  page itself never scrolls (`documentElement.scrollHeight` equals
  `innerHeight`), only `<main>` does, and that no element is wider than the
  viewport.
- First visit: clear `localStorage["site-keyboard-guide-v1"]`, reload, and
  confirm the dialog is modal with focus on "Start browsing"; arrows must not
  move focus behind it; close by button, backdrop, and `Esc`; a reload after
  closing shows no dialog. At a 390px viewport, reload must show no dialog and
  no key bar at all, and the guide key must stay unset; then a desktop reload
  must still show it. `curl` the page and confirm the HTML has no `kbd-guide`
  markup and the main content is intact (crawler and no-JS view).
- If a page was deleted or moved: run `./build.sh` and confirm the old
  directory is gone from `public/` (the prune step in section 2c removes it).
  The deploy builds in place, so anything left behind stays live.
- If fonts changed: every dropdown `value` (minus `default`) has a `data-font`
  rule; every `url("/fonts/...")` exists in `public/fonts/`; `public/fonts/`
  holds exactly the `templates/fonts/*.woff2` set (no retired families);
  `FONTS` in `site.js` matches the option values in `font-switcher.html` and in
  `410.html`; every family's four files parse (`TTFont(path)`).
- Prove a face really loads in the browser, not just in fontTools: Chrome runs
  the OTS sanitizer, which is stricter. Load each file through
  `new FontFace(name, "url(/fonts/<file>.woff2)").load()` and require zero
  rejections. `document.fonts.check()` returns false for a face that simply has
  not been used yet, so it is not a valid pass/fail signal on its own.
- Confirm the size presets move prose but not chrome: at each preset, read the
  root `font-size` (15/16/18px), a prose `font-size`, and the status bar
  `font-size` (must stay 10px). Then reload and confirm `data-size` is applied
  before paint by checking the attribute on `<html>` with scripts blocked.
- Confirm headings follow the body face: set `data-font` on `<html>` to a few
  values and read back the computed `font-family` of `main > h1` and `main h2`.
  Each must start with the same family as `body`. Baskervald X must no longer
  appear on any heading; it is expected only on `blockquote p` and
  `.card-name`.
- If a setting changed: on `public/settings/index.html`, change the font, the
  text size, and the theme, reload, and confirm all three selects restore the
  stored values and the key bar copies agree. Then press `Reset to defaults` and confirm both stored keys
  are gone. Set `localStorage.site-font` to an unknown value and reload: the
  page must fall back to the default face and purge the key.

## Notes

- `README.md` dependency line predates `smarten.py` (build needs `python3`).
- Prettier formats HTML sources only; `public/` is excluded by scope, not by
  `.prettierignore` (there is none). Everything under `content/media/<tool>/` is
  pruned from the `find` in `formatter.sh`: those are self-contained app bundles
  (sensor-hmi, pong) and prettier would rewrite their inline CSS and JS with no
  gain.
- `mockups/` holds throwaway UI exploration. It is not part of the build and
  `formatter.sh` does not check it. Delete the directory when a direction is
  chosen; port the winning rules into `templates/style.css` by hand. The
  `Current` tab is a copy of `public/index.html`, so run `./build.sh` before
  comparing.

## Maintaining this file

- Keep `AGENTS.md` current in the same change: when you find important repo
  facts a future agent needs (moved files, renamed templates, new or changed
  constraints, anything above gone stale), update the relevant section here.
  Docs and code must stay in sync — a correct change with a stale doc is
  incomplete.
