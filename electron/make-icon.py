# The app icon (round 27d): a blue rounded square with a white set square, drawn separately for every size so that its
# straight edges lie on whole pixels (only the rounded corners and the 45 degree edge are smoothed). Drawn 16 times
# larger and reduced with a box filter: an edge on a whole pixel stays one sharp pixel step.
# Only for changing the icon (needs Python with Pillow): python electron/make-icon.py electron/drafting-tool.ico [preview.png]
import struct, io, sys
from PIL import Image, ImageDraw

BLUE = (37, 99, 235, 255)
WHITE = (255, 255, 255, 255)
K = 16

def geom(s):
    r = max(2, round(s * 0.19))                 # corner radius of the square
    x0 = round(s * 0.25); y0 = round(s * 0.19); y1 = s - round(s * 0.19)
    leg = y1 - y0; x1 = x0 + leg                 # right-angled, legs equal: the long edge at 45 degrees
    t = 0 if s < 24 else max(2, round(s * 0.12)) # width of the white band; small sizes are a plain triangle
    d = round(t * 2 ** 0.5)                      # the same band across the 45 degree edge
    return r, (x0, y0, x1, y1), t, d

def draw(s):
    r, (x0, y0, x1, y1), t, d = geom(s)
    big = Image.new('RGBA', (s * K, s * K), (0, 0, 0, 0))
    g = ImageDraw.Draw(big)
    g.rounded_rectangle([0, 0, s * K - 1, s * K - 1], radius=r * K, fill=BLUE)
    e = lambda v: v * K - 1 # PIL fills a polygon up to and including its edge: the last big pixel before v
    g.polygon([(x0 * K, y0 * K), (x0 * K, e(y1)), (e(x1), e(y1))], fill=WHITE)
    if t:
        ix, iy1 = x0 + t, y1 - t
        iy0 = y0 + t + d
        ix1 = ix + (iy1 - iy0)
        if ix1 - ix >= 2:
            g.polygon([(ix * K, iy0 * K), (ix * K, e(iy1)), (e(ix1), e(iy1))], fill=BLUE)
    return big.resize((s, s), Image.BOX)

def dib(im):
    s = im.size[0]
    px = im.load()
    rows = b''
    for y in range(s - 1, -1, -1):              # bottom-up, BGRA
        for x in range(s):
            r, g, b, a = px[x, y]
            rows += bytes((b, g, r, a))
    stride = ((s + 31) // 32) * 4               # the AND mask (all 0: the alpha channel decides)
    mask = b'\0' * stride * s
    hdr = struct.pack('<IiiHHIIiiII', 40, s, s * 2, 1, 32, 0, len(rows) + len(mask), 0, 0, 0, 0)
    return hdr + rows + mask

def ico(path, sizes):
    data = []
    for s in sizes:
        im = draw(s)
        if s >= 256:
            b = io.BytesIO(); im.save(b, 'PNG'); data.append((s, b.getvalue()))
        else:
            data.append((s, dib(im)))
    out = struct.pack('<HHH', 0, 1, len(data))
    off = 6 + 16 * len(data)
    for s, d in data:
        out += struct.pack('<BBBBHHII', s % 256, s % 256, 0, 0, 1, 32, len(d), off); off += len(d)
    for s, d in data: out += d
    open(path, 'wb').write(out)

if __name__ == '__main__':
    ico(sys.argv[1], [16, 20, 24, 32, 40, 48, 64, 256])
    if len(sys.argv) > 2: # a preview: every size, 8 times enlarged
        sizes = [16, 20, 24, 32, 40, 48, 64]
        W = sum(s * 8 + 10 for s in sizes)
        row = Image.new('RGBA', (W, 64 * 8), (200, 200, 200, 255)); x = 0
        for s in sizes:
            im = draw(s).resize((s * 8, s * 8), Image.NEAREST); row.paste(im, (x, 0), im); x += s * 8 + 10
        row.save(sys.argv[2])
