# enlarge the true-size icons of the 109b table (light and dark) from the screenshot: per icon one row, K x
import json, sys
from PIL import Image, ImageDraw
sc = sys.argv[1] if len(sys.argv) > 1 else '100'; K = int(sys.argv[3]) if len(sys.argv) > 3 else 10; names = sys.argv[2].split(',') if len(sys.argv) > 2 else None
im = Image.open('shot-%s.png' % sc).convert('RGB'); B = json.load(open('boxes-%s.json' % sc))
rows = {}
for n, L, k, x, y, w in B:
    if names and n not in names: continue
    rows.setdefault(n, []).append((L, k, x, y, w))
W = max(sum((w * K + 8) for _, _, _, _, w in r) for r in rows.values()) + 10
H = sum(max(w for *_, w in r) * K + 14 for r in rows.values())
out = Image.new('RGB', (W, H), (200, 200, 200)); Y = 0; dr = ImageDraw.Draw(out)
for n, r in rows.items():
    X = 0; h = max(w for *_, w in r)
    for L, k, x, y, w in r:
        out.paste(im.crop((x, y, x + w, y + w)).resize((w * K, w * K), Image.NEAREST), (X, Y + 12)); dr.text((X + 2, Y), n[:10] + ' ' + L, fill=(0, 0, 0)); X += w * K + 8
    Y += h * K + 14
out.save('zoom-%s.png' % sc)
