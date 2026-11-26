#!/bin/sh
# Beago Cirius tiny site builder.
# Tools used: sh, cat, printf, mkdir, cp, find, sort, date, python3 (only for
# smarten.py's quote filter). No other deps.
#
# Source of truth:
#   content/<path>/page.meta   shell vars: TITLE_FULL, PLAIN_TITLE, DESCRIPTION,
#                               CANONICAL, OG_TYPE, LANG, LOCALE, DATE, SITEMAP,
#                               BODY_CLASS (optional <body class>, e.g. "front"
#                               or "gallery")
#   content/<path>/body.html   inner <main> fragment (no <main> tags).
#                               Write plain ' for single quotes; the build
#                               smartens them to '/'. Double quotes are hand-set
#                               &ldquo;/&rdquo; in the source.
#   content/<path>/body.md     alternative body source, rendered to HTML by
#                               md.py and then smartened like body.html. Used
#                               for vendored READMEs (see sync-readme.sh); a
#                               page has one body, either .html or .md.
#   content/media/             site media, copied verbatim to public/media/
#   content/*.{png,ico,svg,txt,webmanifest}  site-root static files, copied to public/
#   templates/statusbar.html, rail.html, keybar.html, 410.html
#                              chrome: status bar, section rail, key bar
#   templates/site.js          chrome behaviour: current section, clock, filter
#                              console, keyboard (copied verbatim to public/)
#   md.py                      stdin->stdout Markdown->HTML filter, applied to
#                              body.md only
#   smarten.py                 stdin->stdout HTML filter, applied to every body
#   slashlinks.py              stdin->stdout HTML filter, adds the trailing slash
#                              to internal page links (see page_url below)
#
# Output: public/<path>/index.html + public/sitemap.xml + public/410.html
#   + public/media/ + public/{favicons,robots.txt,...} (all copied from content/)
#
# Add a page: mkdir content/<path>, write page.meta + body.html, run ./build.sh
#   BODY_CLASS is optional; "front" (/) and "gallery" (image pages) lift the
#   narrow reading measure, "tabs" turns the page's h2 groups into a tab bar. DATE='' means "use build date" (for section indexes).
#   SITEMAP=0 excludes the page from sitemap.xml (kept for /posts, /recaps,
#   /summaries indexes to match the existing sitemap).
set -e
cd "$(dirname "$0")"

# Include user-local tools (typst/cwebp installed without root) as well as the
# system locations. /usr/local/bin stays first so a system-wide install wins.
PATH="/usr/local/bin:${HOME:-/root}/.local/bin:$PATH"
export PATH

command -v python3 >/dev/null || {
    echo "build.sh needs python3 (smarten.py quote filter)" >&2
    exit 1
}

T=templates
C=content
OUT=public
typst_failed=0

# Build stamp for the chrome: the rail foot prints the issue (year.month) and
# the section count read straight from rail.html, and the key bar prints the
# copyright year. Nothing here is authored by hand in a template.
ISSUE=$(date -u +%Y.%m)
YEAR=$(date -u +%Y)
SECTIONS=$(grep -c 'class="nav-item"' "$T/rail.html" || true)

# Every page is a directory: Caddy answers /posts/ with 200 and 308s the
# slashless /posts to it. Canonical URLs, og:url, the sitemap, and internal
# links must all use the slash form or Google files the page as "Page with
# redirect" (or as an alternate of a URL that redirects). page_url() appends
# the slash; slashlinks.py does the same for href values at build time.
page_url() {
    case $1 in
        */) printf '%s' "$1" ;;
        *) printf '%s/' "$1" ;;
    esac
}

render_page() {
    meta=$1
    body=$2
    out=$3
    TITLE_FULL=
    PLAIN_TITLE=
    DESCRIPTION=
    CANONICAL=
    OG_TYPE=website
    LANG=en
    LOCALE=en
    BODY_CLASS=
    # shellcheck disable=SC1090
    . "./$meta"
    CANONICAL=$(page_url "$CANONICAL")
    tmp_page=$(mktemp)
    {
        printf '<!DOCTYPE html>\n<html lang="%s">\n\n<head>\n' "$LANG"
        printf '    <meta charset="UTF-8">\n'
        printf '    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
        printf '    <meta name="google-site-verification" content="WueWgxazZfzyRmReKOxkb36Ub42Dz-ZLndfjb3HkzVs" />\n'
        printf '    <title>%s</title>\n' "$TITLE_FULL"
        printf '    <meta name="description" content="%s">\n' "$DESCRIPTION"
        printf '    <link rel="canonical" href="%s">\n' "$CANONICAL"
        printf '    <meta name="author" content="Aaron P. Murniadi">\n'
        printf '    <meta name="robots" content="index, follow">\n'
        printf '    <meta name="generator" content="Beago Cirius static site generator">\n'
        printf '\n'
        printf '    <meta property="og:site_name" content="Beago Cirius">\n'
        printf '    <meta property="og:type" content="%s">\n' "$OG_TYPE"
        printf '    <meta property="og:title" content="%s">\n' "$PLAIN_TITLE"
        printf '    <meta property="og:description" content="%s">\n' "$DESCRIPTION"
        printf '    <meta property="og:url" content="%s">\n' "$CANONICAL"
        printf '    <meta property="og:image" content="https://aaron.beago-cirius.ts.net/avatar.jpg">\n'
        printf '    <meta property="og:locale" content="%s">\n' "$LOCALE"
        printf '\n'
        printf '    <meta name="twitter:card" content="summary_large_image">\n'
        printf '    <meta name="twitter:site" content="@aaronpmurniadi">\n'
        printf '    <meta name="twitter:title" content="%s">\n' "$PLAIN_TITLE"
        printf '    <meta name="twitter:description" content="%s">\n' "$DESCRIPTION"
        printf '    <meta name="twitter:image" content="https://aaron.beago-cirius.ts.net/avatar.jpg">\n'
        printf '\n'
        printf '    <link rel="icon" href="/favicon.ico" sizes="any">\n'
        printf '    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n'
        printf '    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n'
        printf '    <link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png">\n'
        printf '    <link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
        printf '    <link rel="manifest" href="/site.webmanifest">\n'
        printf '    <link rel="stylesheet" href="/style.css">\n'
        printf '    <link rel="stylesheet" href="/prism.css">\n'
        printf '    <link rel="stylesheet" href="/prism-okaidia.css">\n'
        printf '    <script>try{var f=localStorage.getItem("site-font");if(f)document.documentElement.setAttribute("data-font",f)}catch(e){}try{var z=localStorage.getItem("site-size");if(z&&z!=="normal")document.documentElement.setAttribute("data-size",z)}catch(e){}try{var t=localStorage.getItem("site-theme");if(t){document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t==="dark"?"dark":"light"}}catch(e){}</script>\n'
        printf '\n    \n\n    \n\n    \n</head>\n\n<body class="%s">\n    \n' "$BODY_CLASS"
        printf '        <div class="device">\n'
        cat "$T/statusbar.html"
        printf '            <div class="shell">\n'
        printf '                <nav class="rail" aria-label="Sections">\n'
        cat "$T/rail.html"
        printf '                    <div class="rail-foot">\n'
        printf '                        <span>Issue %s</span>\n' "$ISSUE"
        printf '                        <span>%s sections</span>\n' "$SECTIONS"
        printf '                        <span>Static site</span>\n'
        printf '                    </div>\n'
        printf '                </nav>\n'
        printf '                <main>\n'
        case $body in
            *.md) python3 ./md.py < "$body" | python3 ./smarten.py ;;
            *) python3 ./smarten.py < "$body" ;;
        esac
        printf '                </main>\n'
        printf '            </div>\n'
        printf '            <footer class="keybar">\n'
        cat "$T/keybar.html"
        printf '                <div class="keybar-meta">\n'
        cat "$T/font-switcher.html"
        cat "$T/size-switcher.html"
        cat "$T/theme-switcher.html"
        printf '                    <span class="keybar-stamp">&copy; %s Aaron P. Murniadi</span>\n' "$YEAR"
        printf '                </div>\n'
        printf '            </footer>\n'
        printf '        </div>\n'
        printf '    <script src="/prism.js" defer></script>\n'
        printf '    <script src="/site.js" defer></script>\n'
    printf '\n    \n    \n</body>\n\n</html>'
    } > "$tmp_page"
    python3 ./slashlinks.py < "$tmp_page" > "$out"
    rm -f "$tmp_page"
}

# 1. Pages: content/<stem>/ -> public/<stem>/index.html (stem "index" -> public/)
for meta in $(find "$C" -name page.meta | sort); do
    dir=${meta%/*}
    stem=${dir#"$C/"}
    body="$dir/body.html"
    if [ ! -f "$body" ] && [ -f "$dir/body.md" ]; then
        body="$dir/body.md"
    fi
    if [ "$stem" = "index" ]; then
        out="$OUT/index.html"
    else
        out="$OUT/$stem/index.html"
    fi
    mkdir -p "${out%/*}"
    render_page "$meta" "$body" "$out"
done

# 2. Error page: its nav links still need the trailing slash
python3 ./slashlinks.py < "$T/410.html" > "$OUT/410.html"
cp "$T/style.css" "$OUT/style.css"
cp "$T/prism.css" "$OUT/prism.css"
cp "$T/prism-okaidia.css" "$OUT/prism-okaidia.css"
cp "$T/prism.js" "$OUT/prism.js"
cp "$T/site.js" "$OUT/site.js"
# Clear the font directory first: a retired family must not linger in the
# deploy, and the server builds in place, so a plain copy would keep it forever.
rm -rf "$OUT/fonts"
mkdir -p "$OUT/fonts"
cp "$T/fonts/"*.woff2 "$OUT/fonts/"

# 2a. Compile Typst sources to PDF + first-page webp previews. The generated
# files live alongside the .typ sources, so they are picked up by the
# content/media/ -> public/media/ copy below. build_typst.sh only rebuilds
# sources whose .pdf/.webp are missing or older than the .typ (or a local
# .typ import), so a cron run does no Typst work when nothing changed.
if [ -f "$C/media/typst/build_typst.sh" ]; then
    typst_missing=
    command -v typst >/dev/null 2>&1 || typst_missing="$typst_missing typst"
    command -v pdftocairo >/dev/null 2>&1 || typst_missing="$typst_missing pdftocairo"
    command -v cwebp >/dev/null 2>&1 || typst_missing="$typst_missing cwebp"

    if [ -n "$typst_missing" ]; then
        printf 'warning: Typst toolchain incomplete:%s\n' "$typst_missing" >&2
        printf 'warning: run ~/scripts/setup-blog-typst.sh to install it\n' >&2
        typst_failed=1
    elif ! (cd "$C/media/typst" && bash build_typst.sh); then
        printf 'warning: Typst build failed; existing PDFs/WebPs were kept\n' >&2
        typst_failed=1
    fi
fi

# 2b. Static assets from content/: site-root files + media/
# Any regular file directly under content/ (favicons, robots.txt,
# site.webmanifest, svg) is copied to public/. content/media/ -> public/media/.
mkdir -p "$OUT"
for f in "$C"/*; do
    [ -f "$f" ] && cp "$f" "$OUT/"
done
if [ -d "$C/media" ]; then
    rm -rf "$OUT/media"
    cp -R "$C/media" "$OUT/media"
fi

# 2c. Prune stale page directories. The deploy host builds in place, so a page
#     deleted from content/ would otherwise stay live forever. media/ and
#     fonts/ are copied wholesale and are skipped; every other directory under
#     public/ must mirror a directory under content/.
prune_stale() {
    for dir in "$1"/*/; do
        [ -d "$dir" ] || continue
        rel=${dir#"$OUT"/}
        rel=${rel%/}
        case $rel in
            media | fonts) continue ;;
        esac
        if [ -d "$C/$rel" ]; then
            prune_stale "$dir"
        else
            rm -rf "$dir"
        fi
    done
}
prune_stale "$OUT"

# 3. Sitemap: loc + lastmod come straight from page.meta, so existing links
#    (incl. trailing-slash quirks and the 2025-12-01 lastmod) are preserved.
{
    printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for meta in $(find "$C" -name page.meta | sort); do
        CANONICAL=
        DATE=
        SITEMAP=1
        # shellcheck disable=SC1090
        . "./$meta"
        [ "$SITEMAP" = "0" ] && continue
        [ -z "$CANONICAL" ] && continue
        [ -z "$DATE" ] && DATE=$(date +%F)
        printf '  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n  </url>\n' "$(page_url "$CANONICAL")" "$DATE"
    done
    printf '</urlset>\n'
} > "$OUT/sitemap.xml"

# The HTML site is complete even if Typst failed, but return nonzero so the
# cron job logs the problem instead of silently serving stale PDFs.
if [ "$typst_failed" -ne 0 ]; then
    exit 1
fi
