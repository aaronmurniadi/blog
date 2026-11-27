#!/bin/sh
# Format all sources for consistency. Tools used: sh + prettier.
#   ./formatter.sh          check mode: lists unformatted files, exit 1 if any
#   ./formatter.sh --write  format in place, then rebuild public/ via build.sh
#
# Scope: HTML sources only (content/**/body.html, templates/*.html).
# public/ is build output (see .prettierignore) and is never formatted.
# Vendored app bundles are shipped byte-identical and are not formatted either:
# every content/media/<tool>/ directory holds a self-contained app whose inline
# CSS and JS prettier would rewrite for no benefit (sensor-hmi, pong).
# Shell files (build.sh, formatter.sh, page.meta) get a syntax check only.
set -e
cd "$(dirname "$0")"

HTML_FILES=$(find content templates -name '*.html' -not -path 'content/media/*/*' | sort)

check_shell() {
    sh -n build.sh
    sh -n formatter.sh
    sh -n sync-readme.sh
    python3 -c "import ast; ast.parse(open('md.py').read())"
    python3 -c "import ast; ast.parse(open('smarten.py').read())"
    python3 -c "import ast; ast.parse(open('slashlinks.py').read())"
    python3 -c "import ast; ast.parse(open('templates/fonts/vendor-ui-fonts.py').read())"
    # Interface script: syntax gate only when node is present (the deploy host
    # needs sh + python3, not node).
    if command -v node >/dev/null 2>&1; then
        node --check templates/site.js
    fi
    for meta in $(find content -name page.meta | sort); do
        sh -n "$meta" || exit 1
        ( . "./$meta" ) || exit 1
    done
}

case "${1:-}" in
    --write)
        check_shell
        prettier --write $HTML_FILES
        ./build.sh
        ;;
    *)
        check_shell
        prettier --check $HTML_FILES
        ;;
esac
