#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""build/compress_art.py —— 把 assets 下的 PNG 压成 webp（游戏里只加载 webp）
用法：python build/compress_art.py [--keep-png]
"""
import os, sys, glob
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
KEEP = "--keep-png" in sys.argv

# 目录 -> (最大宽度, 质量)
RULES = {
    "portrait": (768, 84),
    "faction": (512, 86),
    "realm": (512, 86),
    "root": (512, 86),
    "region": (1440, 82),
    "ending": (1440, 82),
    "ui": (max(0, 0) or 1440, 84),
}

def target_size(img, maxw):
    w, h = img.size
    if w <= maxw:
        return img
    return img.resize((maxw, round(h * maxw / w)), Image.LANCZOS)

total_in = total_out = 0
rows = []
for sub in sorted(RULES):
    d = os.path.join(ASSETS, sub)
    if not os.path.isdir(d):
        continue
    for p in sorted(glob.glob(os.path.join(d, "*.png"))):
        maxw, q = RULES[sub]
        if sub == "ui" and os.path.basename(p) == "paper.png":
            maxw, q = 640, 80
        out = p[:-4] + ".webp"
        with Image.open(p) as im:
            im = im.convert("RGB")
            im = target_size(im, maxw)
            im.save(out, "WEBP", quality=q, method=6)
            rows.append((os.path.relpath(out, ROOT), im.size, os.path.getsize(p), os.path.getsize(out)))
        total_in += os.path.getsize(p)
        total_out += os.path.getsize(out)
        if not KEEP:
            os.remove(p)

for r, size, a, b in rows:
    print(f"{r:44s} {size[0]}x{size[1]:<5d} {a/1024:8.0f}KB -> {b/1024:6.0f}KB")
print(f"\n{len(rows)} 张：{total_in/1048576:.1f}MB -> {total_out/1048576:.1f}MB")
