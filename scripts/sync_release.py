#!/usr/bin/env python3
"""Sync latest xueyang-dev/Folith release metadata statically into site HTML."""

from __future__ import annotations

import argparse
import json
import os
import re
import ssl
import sys
import urllib.request
from pathlib import Path

API_URL = "https://api.github.com/repos/xueyang-dev/Folith/releases/latest"
ROOT = Path(__file__).resolve().parent.parent
TARGET_FILES = [
    ROOT / "index.html",
    ROOT / "zh/index.html",
    ROOT / "fr/index.html",
    ROOT / "ar/index.html",
    ROOT / "guide/index.html",
    ROOT / "zh/guide/index.html",
    ROOT / "fr/guide/index.html",
    ROOT / "ar/guide/index.html",
]


def _ssl_context() -> ssl.SSLContext:
    try:
        import certifi  # type: ignore

        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def fetch_latest_release() -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "folith-site-release-sync",
    }
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(API_URL, headers=headers)
    with urllib.request.urlopen(req, timeout=20, context=_ssl_context()) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fmt_mb(size_bytes: int) -> str:
    return f"{round(size_bytes / (1024 * 1024))} MB"


def extract_assets(release: dict) -> tuple[str, dict[str, str], dict[str, str]]:
    tag = str(release.get("tag_name") or "").strip()
    if not tag:
        raise RuntimeError("Latest release missing tag_name")

    assets = release.get("assets") or []
    urls: dict[str, str] = {}
    sizes: dict[str, str] = {}

    for asset in assets:
        name = str(asset.get("name") or "")
        url = str(asset.get("browser_download_url") or "")
        size = int(asset.get("size") or 0)
        low = name.lower()
        if low.endswith(".dmg") and "arm64" in low:
            urls["mac"] = url
            sizes["mac"] = fmt_mb(size)
        elif low.endswith(".exe") and "setup" in low:
            urls["win-exe"] = url
            sizes["win-exe"] = fmt_mb(size)
        elif low.endswith(".zip") and "windows" in low:
            urls["win-zip"] = url
            sizes["win-zip"] = fmt_mb(size)
        elif name == "SHA256SUMS.txt":
            urls["sums"] = url

    missing = [k for k in ("mac", "win-exe", "win-zip", "sums") if k not in urls]
    if missing:
        raise RuntimeError(f"Release {tag} is missing expected assets: {', '.join(missing)}")

    return tag, urls, sizes


def update_html(content: str, tag: str, urls: dict[str, str], sizes: dict[str, str]) -> str:
    # Update <span ... data-ver ...>vX.Y.Z</span>
    content = re.sub(
        r'(<span\b[^>]*\bdata-ver\b[^>]*>)[^<]*(</span>)',
        rf'\g<1>{tag}\g<2>',
        content,
    )

    # Update <a ... data-dl="KEY" ... href="..."> (supports either attribute order)
    def replace_dl(match: re.Match[str]) -> str:
        tag_str = match.group(0)
        key_m = re.search(r'\bdata-dl="([^"]+)"', tag_str)
        if not key_m:
            return tag_str
        key = key_m.group(1)
        new_url = urls.get(key)
        if not new_url:
            return tag_str
        return re.sub(r'\bhref="[^"]*"', f'href="{new_url}"', tag_str, count=1)

    content = re.sub(r'<a\b[^>]*\bdata-dl="[^"]+"[^>]*>', replace_dl, content)

    # Update <span ... data-size="KEY" ...>155 MB</span>
    def replace_size(match: re.Match[str]) -> str:
        open_tag, key, close_tag = match.group(1), match.group(2), match.group(3)
        new_size = sizes.get(key)
        if not new_size:
            return match.group(0)
        return f"{open_tag}{new_size}{close_tag}"

    content = re.sub(
        r'(<span\b[^>]*\bdata-size="([^"]+)"[^>]*>)[^<]*(</span>)',
        replace_size,
        content,
    )
    return content


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync latest Folith release into HTML files.")
    parser.add_argument("--dry-run", action="store_true", help="Report changes without writing files.")
    args = parser.parse_args()

    release = fetch_latest_release()
    tag, urls, sizes = extract_assets(release)
    print(f"Latest release: {tag}")
    for key in ("mac", "win-exe", "win-zip", "sums"):
        size_part = f" ({sizes[key]})" if key in sizes else ""
        print(f"  {key}: {urls[key]}{size_part}")

    changed = 0
    for path in TARGET_FILES:
        if not path.exists():
            print(f"WARN: missing file {path}", file=sys.stderr)
            continue
        original = path.read_text(encoding="utf-8")
        updated = update_html(original, tag, urls, sizes)
        if updated != original:
            changed += 1
            rel = path.relative_to(ROOT)
            if args.dry_run:
                print(f"[dry-run] would update {rel}")
            else:
                path.write_text(updated, encoding="utf-8")
                print(f"Updated {rel}")

    if changed == 0:
        print("All files already up to date.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
