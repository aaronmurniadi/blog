# blog

Beago Cirius tiny static site.

Build only depends on: `sh`, `cat`, `printf`, `mkdir`, `cp`, `find`, `sort`, `date`.

## Layout

| Path                                                                        | What it is                                                                                                                                 |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `content/<path>/page.meta`                                                  | Per-page shell vars: `TITLE_FULL`, `PLAIN_TITLE`, `DESCRIPTION`, `CANONICAL`, `OG_TYPE`, `LANG`, `LOCALE`, `DATE`, `SITEMAP`, `BODY_CLASS` |
| `content/<path>/body.html`                                                  | Inner `<main>` fragment (no `<main>` tags)                                                                                                 |
| `content/<path>/body.md`                                                    | Alternative body: Markdown, rendered by `md.py` (used for vendored READMEs)                                                                |
| `content/media/`                                                            | Site media (`images/`, `typst/`, …), copied verbatim to `public/media/`                                                                    |
| `content/*.{png,ico,svg,txt,webmanifest}`                                   | Site-root static files (favicons, `robots.txt`, `site.webmanifest`, logo), copied to `public/`                                             |
| `templates/statusbar.html`, `rail.html`, `keybar.html`                      | Device shell: status bar, section rail, key bar                                                                                            |
| `templates/410.html`, `style.css`, `prism.css`, `prism.js`, `fonts/*.woff2` | Copied verbatim to `public/`                                                                                                               |
| `templates/site.js`                                                         | Interface script: current section, clock, font + size + theme binding, tabs, filter console, keyboard                                      |
| `public/`                                                                   | Build output, git-ignored (`.gitignore`)                                                                                                   |
| `build.sh`                                                                  | The site builder                                                                                                                           |
| `md.py`                                                                     | Markdown to HTML filter for `body.md` (python3 stdlib only)                                                                                |
| `smarten.py`                                                                | Straight-quote to curly-quote filter for every body                                                                                        |
| `sync-readme.sh`                                                            | Vendors the OfxHost `README.md` into `content/ofxhost/body.md`                                                                             |
| `templates/fonts/vendor-ui-fonts.py`                                        | Manual tool: downloads and subsets the body faces (needs network, never run by the build)                                                    |
| `formatter.sh`                                                              | `prettier --check` on HTML sources + `sh -n` on shell/`page.meta`; `--write` formats and rebuilds                                          |
| `serve-local.sh`                                                            | Local preview: `python3 -m http.server --directory public`                                                                                 |
| `Caddyfile`                                                                 | Local/prod static server for `public/` with 410 handling                                                                                   |

## Build

```bash
./build.sh
```

1. Pages: `content/<stem>/` → `public/<stem>/index.html` (`content/index/` → `public/index.html`).
2. Copies: `templates/410.html`, `style.css`, `prism.css/js`, `site.js`, `fonts/*.woff2`; site-root files + `media/` from `content/`.
3. Sitemap: `public/sitemap.xml` from `page.meta` (`CANONICAL` + `DATE`; `DATE=''` means build date, `SITEMAP=0` excludes).

## Add a page

```bash
mkdir content/<path>
# write content/<path>/page.meta + content/<path>/body.html
./build.sh
```

A page can take its body from Markdown instead: write `content/<path>/body.md`
and `build.sh` renders it with `md.py`, then smartens it like `body.html`. A
page has one body, either `.html` or `.md`. `/ofxhost/` does this: its body is a
copy of the project README, kept current by `./sync-readme.sh`.

## Format / check

```bash
./formatter.sh          # prettier --check on content/**/body.html + templates/*.html, sh -n on shell files
./formatter.sh --write  # prettier --write, then rebuild via build.sh
```

`public/` is never formatted.

## Preview

```bash
./serve-local.sh        # PORT env or arg, default 8000
./serve-local.sh 8080
```

Or via Caddy (serves `public/` on `127.0.0.1:8002`, missing paths → `410.html` with 410 status, long cache on static assets):

```bash
caddy run --config Caddyfile
```

## Deploy layout (Caddy + Anubis)

`Caddyfile` in repo is the internal static backend:

```caddy
:8002 {
	bind 127.0.0.1
	root * public
	encode zstd gzip
	# …long cache on images/fonts/media (*.ico *.gif *.jpg *.jpeg *.png *.svg
	# *.webp *.avif *.pdf *.mp4 *.webm *.woff *.woff2), short cache on CSS/JS;
	# missing paths raise 410 and serve /410.html with X-Robots-Tag: noindex
}
```

Regenerate `public/` after editing content, then reload Caddy if needed.

For private access from a Tailscale device, use the tailnet-only listener on
port 8443 (`tailscale serve status`), which skips the public Funnel ingress:

```text
https://aaron.beago-cirius.ts.net:8443/
```
