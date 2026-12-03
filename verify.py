#!/usr/bin/env python3
"""Verify news-image-20261129 entry: caps, determinism, cwd-independence, thumbnail."""
import hashlib
import os
import subprocess
import sys
from PIL import Image

REPO = os.path.expanduser("~/workspace/makefun/news-image-20261129")
OUT1 = os.path.join(REPO, "out")
OUT2 = "/tmp/news29-run2"
OUT3 = "/tmp/news29-runcwd"

fails = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (" — " + detail if detail else ""))
    if not ok:
        fails.append(name)


def run(env_extra, cwd, outdir):
    env = dict(os.environ)
    env["MAKEFUN_OUTPUT_DIR"] = outdir
    env.update(env_extra)
    r = subprocess.run(["node", os.path.join(REPO, "main.ts")], cwd=cwd, env=env,
                       capture_output=True, text=True, timeout=120)
    if r.returncode != 0:
        print(r.stdout)
        print(r.stderr)
        raise SystemExit("run failed in " + cwd)
    return os.path.join(outdir, "entry.png")


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


# run 1: from the repo, default out dir
p1 = run({}, REPO, OUT1)
# run 2: same cwd again (byte-identical double run)
p2 = run({}, REPO, OUT2)
# run 3: from a different cwd
os.makedirs(OUT3, exist_ok=True)
p3 = run({}, "/tmp", OUT3)

size = os.path.getsize(p1)
im = Image.open(p1)
w, h = im.size

check("file exists", os.path.exists(p1))
check("size <= 1,048,576 B", size <= 1048576, f"{size} B")
check("dimensions <= 1024x1024", w <= 1024 and h <= 1024, f"{w}x{h}")
check("PNG magic", open(p1, "rb").read(8) == b"\x89PNG\r\n\x1a\n")
check("byte-identical double run", sha(p1) == sha(p2), sha(p1)[:16])
check("cwd-independent run", sha(p1) == sha(p3), sha(p3)[:16])
check("size identical across runs", os.path.getsize(p1) == os.path.getsize(p2) == os.path.getsize(p3))

# thumbnail: 300 px wide, save for visual check
thumb = im.resize((300, 300), Image.LANCZOS)
thumb.save("/tmp/news29-thumb300.png")
check("thumbnail saved (300x300)", thumb.size == (300, 300))

# content sanity: count non-paper pixels per band (image is not blank)
import collections
px = im.convert("RGB")
hist = collections.Counter(px.getdata())
check("image has content (many colours)", len(hist) > 500, f"{len(hist)} distinct colours")

print()
print("entry.png:", p1, size, "bytes,", f"{w}x{h}", "sha256", sha(p1)[:16] + "...")
if fails:
    print("FAILURES:", fails)
    sys.exit(1)
print("ALL CHECKS PASSED")
