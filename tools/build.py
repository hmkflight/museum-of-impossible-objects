#!/usr/bin/env python3
"""Fold src/ into one self-contained index.html at the repo root.

The museum is written as plain files in src/ (one stylesheet, one script per room).
This inlines them so the finished building is a single file you can double-click.
Usage:  python3 tools/build.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "index.html"


def inline(html: str) -> str:
    def css(m):
        path = SRC / m.group(1)
        return "<style>\n" + path.read_text(encoding="utf-8").strip() + "\n</style>"

    def js(m):
        path = SRC / m.group(1)
        code = path.read_text(encoding="utf-8").strip()
        if "</script" in code.lower():
            sys.exit(f"{path} contains '</script', which would end the inline block early")
        return f"<script>\n/* {m.group(1)} */\n" + code + "\n</script>"

    html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, html)
    html = re.sub(r'<script src="(js/[^"]+)"></script>', js, html)
    return html


def main():
    html = (SRC / "index.html").read_text(encoding="utf-8")
    out = inline(html)
    left = re.findall(r'(?:href|src)="((?:css|js)/[^"]+)"', out)
    if left:
        sys.exit("not inlined: " + ", ".join(left))
    OUT.write_text(out, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({len(out.encode('utf-8')) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
