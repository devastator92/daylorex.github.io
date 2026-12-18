"""Run python _tools/version_assets.py after staging changed assets and before committing index.html."""
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
index = root / "index.html"
assets = {}
entries = subprocess.check_output(
    ["git", "ls-files", "--stage", "-z", "--", "assets/main"], cwd=root
)
for entry in entries.decode().split("\0"):
    if entry:
        meta, path = entry.split("\t", 1)
        mode, oid, stage = meta.split()
        if stage != "0":
            raise SystemExit(f"Resolve merge conflicts in {path}")
        assets[path] = oid[:12]

def version(match):
    path = match[1]
    if path not in assets:
        raise SystemExit(f"Stage the missing asset first: {path}")
    return path + "?v=" + assets[path]

html = index.read_bytes().decode("utf-8")
pattern = r'(?<=[\s"/])(assets/main/[\w.-]+\.(?:css|js|webp|png|jpg|ico|avif))(?:\?v=[\da-f]+)?(?=["\s,])'
parts = re.split(r'(<!--[\s\S]*?-->)', html)
updated = "".join(part if i % 2 else re.sub(pattern, version, part)
                  for i, part in enumerate(parts))
if updated != html:
    index.write_bytes(updated.encode("utf-8"))
    print("Updated index.html")
