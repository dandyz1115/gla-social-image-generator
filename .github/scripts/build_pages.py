"""Build the Pages package; keep byte-identical originals in the public Git repository."""
import json
from pathlib import Path
import re
import subprocess
import sys
import tarfile

def git(*args):
    return subprocess.check_output(["git", *args])

destination = Path(sys.argv[1]).resolve()
destination.mkdir(parents=True, exist_ok=False)
revision = git("rev-parse", "HEAD").decode().strip()
if not re.fullmatch(r"[0-9a-f]{40}", revision):
    raise SystemExit("Unexpected Git revision")
prefix = "https://raw.githubusercontent.com/dandyz1115/gla-social-image-generator/"
original_base = f"{prefix}{revision}/booths/"
paths = set(git("ls-tree", "-rz", "--name-only", revision).decode().rstrip("\0").split("\0"))
originals = sorted(p.removeprefix("booths/originals/") for p in paths if p.startswith("booths/originals/"))
name_pattern = r"[0-9a-f]{20}\.(?:png|jpe?g|webp)"
assert originals and all(re.fullmatch(name_pattern, n, re.I) for n in originals)
catalog = json.loads(git("show", revision + ":booths/catalog.json"))
for file in ("booths/catalog.json", "booths/published_backdrops.json"):
    for row in json.loads(git("show", revision + ":" + file)):
        assert re.fullmatch("originals/" + name_pattern, row["original"], re.I)
        assert "booths/" + row["original"] in paths, row["original"]
        assert row["thumbnail"].startswith("thumbs/") and "booths/" + row["thumbnail"] in paths, row["thumbnail"]

# Other sections are exported unaltered; Git excludes unrelated local edits.
exported = sorted(p for p in paths if not p.startswith(("booths/originals/", ".github/")))
with subprocess.Popen(["git", "archive", revision, "--", *exported], stdout=subprocess.PIPE) as proc:
    with tarfile.open(fileobj=proc.stdout, mode="r|") as package:
        package.extractall(destination, filter="data")
    if proc.wait() != 0:
        raise SystemExit("Git archive failed")

def write(path, content):
    (destination / path).write_text(content, encoding="utf-8")

write("booths/originals-source.js", '"use strict";\nwindow.GLA_ORIGINALS_BASE = ' + json.dumps(original_base) + ";\n")
html = (destination / "booths/index.html").read_text(encoding="utf-8")
assert html.count("split-v1") == 2
write("booths/index.html", html.replace("split-v1", revision[:12]))

# Browser fallback only for previously published original-image paths.
assert not (destination / "404.html").exists()
legacy = r'''<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><title>文件位置更新</title>
<p id="message">这个页面不存在。</p>
<a id="next" href="/gla-social-image-generator/">返回首页</a>
<script>
const match = /^\/(?:gla-social-image-generator\/)?booths\/originals\/([0-9a-f]{20}\.(?:png|jpe?g|webp))$/i.exec(location.pathname);
if (match && new Set(__KNOWN__).has(match[1])) {
  const url = new URL(match[1], __BASE__);
  document.querySelector("#message").textContent = "原图已迁移，正在打开。";
  const link = document.querySelector("#next");
  link.href = url.href;
  link.textContent = "打开原图";
  location.replace(url.href);
}
</script></html>'''
write("404.html", legacy.replace("__KNOWN__", json.dumps(originals)).replace("__BASE__", json.dumps(original_base+"originals/")))
size = sum(f.stat().st_size for f in destination.rglob("*") if f.is_file())
if size > 850_000_000:
    raise SystemExit(f"Refusing to publish an oversized Pages package: {size:,} bytes")
print(f"{len(catalog)} gallery entries; {len(originals)} original URLs; {size:,} bytes in Pages artifact")
