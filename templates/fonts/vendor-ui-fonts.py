#!/usr/bin/env python3
"""Vendor the UI sans-serif body faces into templates/fonts/.

MANUAL TOOL. It needs network access and is never called by build.sh, which
must stay offline and deterministic (the deploy host runs it from cron). Run it
only when the family list changes, then commit the .woff2 files and their
license texts.

What it does, per family:
  1. Download the upstream source from the google/fonts repository
     (raw.githubusercontent.com, via the contents API).
  2. If the source is variable, instance it to the two weights the site uses
     (400, 700) and pin any width axis to 100.
  3. Subset to the code points the site actually needs, then write woff2.

Output: <slug>-400.woff2, <slug>-700.woff2, and the italic pairs when upstream
ships them, plus OFL-<slug>.txt. A family with no upstream italic is skipped for
those two files and must be listed in AGENTS.md as a known gap; do not synthesize
an oblique.

Usage:
    python3 templates/fonts/vendor-ui-fonts.py            # vendor everything
    python3 templates/fonts/vendor-ui-fonts.py inter      # one slug
    python3 templates/fonts/vendor-ui-fonts.py --list
    python3 templates/fonts/vendor-ui-fonts.py --css      # emit style.css block

--css needs no network. Paste its output into templates/style.css section 3 so
the @font-face rules, the html[data-font] switches, the file names, and the
option list in font-switcher.html all come from the same manifest.
"""

import json
import sys
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

OUT_DIR = Path(__file__).resolve().parent

# Code points the site needs: ASCII, Latin-1, Latin Extended-A/B, basic Greek
# (the philosophy articles quote single Greek words), general punctuation,
# arrows (the key bar and prose use them), and the common currency signs.
UNICODES = (
    list(range(0x0020, 0x007F))
    + list(range(0x00A0, 0x0100))
    + list(range(0x0100, 0x0250))
    + list(range(0x0370, 0x0400))
    + list(range(0x2000, 0x2070))
    + list(range(0x20A0, 0x20C0))
    + [0x2116, 0x2122, 0x2212, 0x2260, 0x2264, 0x2265]
    + list(range(0x2190, 0x2200))
)

WEIGHTS = (400, 700)

# slug -> (display name, upstream directory, roman files, italic files)
# A file name is either static ("Lato-Regular.ttf") or variable
# ("Inter[opsz,wght].ttf"); any axis not pinned here keeps its default.
FAMILIES = {
    "inter": ("Inter", "inter", ["Inter[opsz,wght].ttf"], ["Inter-Italic[opsz,wght].ttf"], {"opsz": 14}),
    "ibmplexsans": ("IBM Plex Sans", "ibmplexsans", ["IBMPlexSans[wdth,wght].ttf"], ["IBMPlexSans-Italic[wdth,wght].ttf"], {"wdth": 100}),
    "roboto": ("Roboto", "roboto", ["Roboto[wdth,wght].ttf"], ["Roboto-Italic[wdth,wght].ttf"], {"wdth": 100}),
    "opensans": ("Open Sans", "opensans", ["OpenSans[wdth,wght].ttf"], ["OpenSans-Italic[wdth,wght].ttf"], {"wdth": 100}),
    "lato": ("Lato", "lato", ["Lato-Regular.ttf", "Lato-Bold.ttf"], ["Lato-Italic.ttf", "Lato-BoldItalic.ttf"], {}),
    "sourcesans3": ("Source Sans 3", "sourcesans3", ["SourceSans3[wght].ttf"], ["SourceSans3-Italic[wght].ttf"], {}),
    "notosans": ("Noto Sans", "notosans", ["NotoSans[wdth,wght].ttf"], ["NotoSans-Italic[wdth,wght].ttf"], {"wdth": 100}),
    "worksans": ("Work Sans", "worksans", ["WorkSans[wght].ttf"], ["WorkSans-Italic[wght].ttf"], {}),
    "publicsans": ("Public Sans", "publicsans", ["PublicSans[wght].ttf"], ["PublicSans-Italic[wght].ttf"], {}),
    "firasans": ("Fira Sans", "firasans", ["FiraSans-Regular.ttf", "FiraSans-Bold.ttf"], ["FiraSans-Italic.ttf", "FiraSans-BoldItalic.ttf"], {}),
    "manrope": ("Manrope", "manrope", ["Manrope[wght].ttf"], [], {}),
    "dmsans": ("DM Sans", "dmsans", ["DMSans[opsz,wght].ttf"], ["DMSans-Italic[opsz,wght].ttf"], {"opsz": 14}),
    "jakarta": ("Plus Jakarta Sans", "plusjakartasans", ["PlusJakartaSans[wght].ttf"], ["PlusJakartaSans-Italic[wght].ttf"], {}),
    "geist": ("Geist", "geist", ["Geist[wght].ttf"], ["Geist-Italic[wght].ttf"], {}),
    "figtree": ("Figtree", "figtree", ["Figtree[wght].ttf"], ["Figtree-Italic[wght].ttf"], {}),
    "instrumentsans": ("Instrument Sans", "instrumentsans", ["InstrumentSans[wdth,wght].ttf"], ["InstrumentSans-Italic[wdth,wght].ttf"], {"wdth": 100}),
    "atkinson": ("Atkinson Hyperlegible", "atkinsonhyperlegible", ["AtkinsonHyperlegible-Regular.ttf", "AtkinsonHyperlegible-Bold.ttf"], ["AtkinsonHyperlegible-Italic.ttf", "AtkinsonHyperlegible-BoldItalic.ttf"], {}),
}

RAW = "https://raw.githubusercontent.com/google/fonts/main/ofl/{dir}/{name}"


def fetch(url):
    with urllib.request.urlopen(url, timeout=120) as response:
        return response.read()


def fetch_to_temp(dirname, name, tmp):
    url = RAW.format(dir="".join(("", dirname)), name=urllib.request.quote(name))
    target = tmp / name.replace("/", "_")
    target.write_bytes(fetch(url))
    return target


def subset_woff2(source, target, axes=None):
    font = TTFont(source)
    if "fvar" in font:
        instance = instantiateVariableFont(font, axes, inplace=False, updateFontNames=False)
    else:
        instance = font

    options = subset.Options()
    options.flavor = "woff2"
    options.desubroutinize = False
    options.hinting = True
    options.legacy_kern = False
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.recalc_bounds = True
    options.drop_tables += ["DSIG"]

    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=UNICODES)
    subsetter.subset(instance)

    # The browser asks for one weight per face, so the face names must not claim
    # a variable range.
    instance["name"].setName("Regular", 2, 3, 1, 0x409)
    instance.flavor = "woff2"
    instance.save(target)
    return target.stat().st_size


def emit(slug, dirname, sources, axes, tmp, italic=False):
    """Write one woff2 per weight. A variable source is downloaded once and
    instanced per weight; a static family ships one file per weight."""
    written = []
    suffix = "-italic" if italic else ""
    for weight, source_name in zip(WEIGHTS, sources):
        src = fetch_to_temp(dirname, source_name, tmp)
        variable = "fvar" in TTFont(src)
        weights = WEIGHTS if variable else (weight,)
        if not variable and len(sources) != len(WEIGHTS):
            raise SystemExit(f"{slug}: static family needs one file per weight")
        for w in weights:
            pin = dict(axes)
            if variable:
                pin["wght"] = w
            out = OUT_DIR / f"{slug}-{w}{suffix}.woff2"
            written.append((out.name, subset_woff2(src, out, pin or None)))
    return written


def vendor(slug, tmp):
    name, dirname, roman, italic, axes = FAMILIES[slug]
    print(f"== {name} ({slug})")
    written = []

    written += emit(slug, dirname, roman, axes, tmp, italic=False)
    written += emit(slug, dirname, italic, axes, tmp, italic=True)

    if not italic:
        print("   no upstream italic: skipped (document as a known gap)")

    license_path = OUT_DIR / f"OFL-{slug}.txt"
    license_path.write_bytes(fetch(RAW.format(dir=dirname, name="OFL.txt")))
    written.append((license_path.name, license_path.stat().st_size))

    for filename, size in written:
        print(f"   {filename:34} {size / 1024:7.1f} KB")
    return written



def css_block():
    """Emit the @font-face rules and the per-family switches for style.css."""
    lines = []
    for slug, (name, _dirname, roman, italic, _axes) in FAMILIES.items():
        faces = [("normal", 400), ("normal", 700)]
        if italic:
            faces += [("italic", 400), ("italic", 700)]
        for style, weight in faces:
            suffix = "-italic" if style == "italic" else ""
            lines.append("@font-face {")
            lines.append(f'  font-family: "{name}";')
            lines.append(f"  font-style: {style};")
            lines.append(f"  font-weight: {weight};")
            lines.append("  font-display: swap;")
            lines.append(
                f'  src: url("/fonts/{slug}-{weight}{suffix}.woff2") format("woff2");'
            )
            lines.append("}")
            lines.append("")
    for slug, (name, _d, _r, _i, _a) in FAMILIES.items():
        lines.append(f'html[data-font="{slug}"] body {{')
        lines.append(f'  font-family: "{name}", system-ui, sans-serif;')
        lines.append("}")
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--css" in sys.argv:
        print(css_block(), end="")
        return 0

    if "--list" in sys.argv:
        for slug, spec in FAMILIES.items():
            print(f"{slug:15} {spec[0]}")
        return 0

    slugs = args or list(FAMILIES)
    unknown = [s for s in slugs if s not in FAMILIES]
    if unknown:
        print("unknown slug(s): " + ", ".join(unknown), file=sys.stderr)
        return 1

    import tempfile

    total = 0
    with tempfile.TemporaryDirectory() as raw_tmp:
        tmp = Path(raw_tmp)
        for slug in slugs:
            total += sum(size for _, size in vendor(slug, tmp))
    print(f"\ntotal written: {total / 1024 / 1024:.2f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
