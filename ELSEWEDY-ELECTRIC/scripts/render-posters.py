"""Rasterize exported geometry with a depth buffer into transparent first frames."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

source, destination = map(Path, sys.argv[1:3])
destination.mkdir(parents=True, exist_ok=True)
size = 1200
for path in source.glob("*.json"):
    triangles = json.loads(path.read_text(encoding="utf-8"))
    depth = np.full((size, size), np.inf, dtype=np.float32)
    pixels = np.zeros((size, size, 4), dtype=np.uint8)
    for _, color, points in triangles:
        a, b, c = points
        x0, y0, z0 = (a[0] + 1) * size / 2, (1 - a[1]) * size / 2, a[2]
        x1, y1, z1 = (b[0] + 1) * size / 2, (1 - b[1]) * size / 2, b[2]
        x2, y2, z2 = (c[0] + 1) * size / 2, (1 - c[1]) * size / 2, c[2]
        left, right = max(0, int(min(x0, x1, x2))), min(size - 1, int(max(x0, x1, x2)) + 1)
        top, bottom = max(0, int(min(y0, y1, y2))), min(size - 1, int(max(y0, y1, y2)) + 1)
        det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if right < left or bottom < top or abs(det) < 1e-9:
            continue
        yy, xx = np.ogrid[top:bottom + 1, left:right + 1]
        u = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / det
        v = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / det
        w = 1 - u - v
        z = u * z0 + v * z1 + w * z2
        region = depth[top:bottom + 1, left:right + 1]
        mask = (u >= 0) & (v >= 0) & (w >= 0) & (z < region)
        region[mask] = z[mask]
        pixels[top:bottom + 1, left:right + 1][mask] = (*color, 255)
    image = Image.fromarray(pixels).resize((800, 800), Image.Resampling.LANCZOS)
    image.save(destination / (path.stem + ".webp"), "WEBP", quality=92, method=6)
    print(path.stem, flush=True)
