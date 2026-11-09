# round 102a: assembles the comparison sheet from pieces.json (true screen pixels; crops enlarged nearest neighbour)
import json, base64, io, sys, os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'pieces.json')))
F = lambda n, b=False: ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if b else 'segoeui.ttf'), n)
f_title, f_head, f_lab, f_small = F(40, True), F(30, True), F(22, True), F(17)
def img(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
SCALES, THEMES, WEIGHTS = [1, 1.25, 1.5], ['light', 'dark'], [1, 1.5, 2]
ENL = {1: 5, 1.25: 4, 1.5: 4}
# icons that would need a different shape at 2 px (details closer than about 2 px): their key in the bars / their menu
NEW_SHAPE = set(json.loads(sys.argv[1])) if len(sys.argv) > 1 else set()
NEW_SHAPE_MENU = set(tuple(x) for x in json.loads(sys.argv[2])) if len(sys.argv) > 2 else set()
RED, ORANGE = (220, 38, 38), (234, 140, 0)
def key(s, th, W):
    k = '%s-%s-%s' % (('%g' % s), th, ('%g' % W)); return D[k]
def wname(W): return {1: '1 px (today)', 1.5: '1.5 px', 2: '2 px, the Figma way'}[W]
def block(s, th, W):
    e = key(s, th, W); f = ENL[s]
    bars, ta, tb = img(e['bars']), img(e['toolA']), img(e['toolB'])
    crops = [(c['name'], img(c['u'])) for c in e['crops']]
    menus = e['menus']
    al = [img(u) for u in menus[0]['pieces']]; tx = [img(u) for u in menus[1]['pieces']]
    tw = ta.width
    xb = 2 * tw + 24
    LAB = 40
    y_c = LAB + bars.height + 14
    ch = max(c.height for _, c in crops) * f
    y_m = y_c + ch + 30
    mh = max(i.height for i in al + tx) * f
    H = max(LAB + ta.height, LAB + tb.height, y_m + mh + 34)
    Wd = xb + bars.width
    bg = (255, 255, 255) if th == 'light' else (24, 24, 24)
    fg = (20, 20, 20) if th == 'light' else (235, 235, 235)
    B = Image.new('RGB', (Wd, H), bg); d = ImageDraw.Draw(B)
    sub = ''
    if W == 2: sub = '   thin reference lines stay 1 px (align line, dimension ends, text frame); lines on whole pixels'
    if W == 1.5: sub = '   100 %: 1.5 screen px (never whole); 125 / 150 %: 2 screen px, lines on whole pixels'
    if W == 1: sub = '   unchanged: the app as it is today'
    d.text((0, 4), '%s  ·  %d %%  ·  %s' % (wname(W), round(s * 100), th), font=f_lab, fill=fg)
    d.text((d.textlength('%s  ·  %d %%  ·  %s' % (wname(W), round(s * 100), th), font=f_lab) + 4, 7), sub, font=f_small, fill=(130, 130, 130))
    B.paste(ta, (0, LAB)); B.paste(tb, (tw + 10, LAB)); B.paste(bars, (xb, LAB))
    # marks in the bars: red underline = would need a new shape at 2 px; orange = drawn per scaling, shown as it is
    top0 = e['barsR'][1]
    for it in e['list']:
        r = it['r']; col = ORANGE if it['asis'] else (RED if (W == 2 and it['key'] in NEW_SHAPE) else None)
        if not col: continue
        if it['key'].startswith('tool:'):
            y = r[1] + r[3] + 1
            if y < e['cut']: x0, y0 = r[0], LAB + (y - e['tb0'])
            else: x0, y0 = tw + 10 + r[0], LAB + (y - e['cut'])
        else: x0, y0 = xb + r[0], LAB + (r[1] + r[3] + 1 - top0)
        d.rectangle([round(x0), round(y0), round(x0 + r[2]) - 1, round(y0) + max(1, round(s * 2)) - 1], fill=col)
    x = xb
    for name, c in crops:
        big = c.resize((c.width * f, c.height * f), Image.NEAREST)
        B.paste(big, (x, y_c)); d.text((x, y_c + big.height + 2), name, font=f_small, fill=fg); x += big.width + 14
    d.text((x + 8, y_c + 4), 'enlarged %d×' % f, font=f_small, fill=(130, 130, 130))
    x = xb
    for grp, items, nm in ((0, al, 'Align / distribute menu'), (1, tx, 'Text menu: alignment')):
        x0 = x
        for i, c in enumerate(items):
            big = c.resize((c.width * f, c.height * f), Image.NEAREST); B.paste(big, (x, y_m))
            if W == 2 and (grp, i) in NEW_SHAPE_MENU: d.rectangle([x, y_m + big.height + 1, x + big.width - 1, y_m + big.height + 3], fill=RED)
            x += big.width + 6
        d.text((x0, y_m + mh + 6), nm, font=f_small, fill=fg); x += 30
    return B
blocks = {(s, th, W): block(s, th, W) for s in SCALES for th in THEMES for W in WEIGHTS}
colw = max(b.width for b in blocks.values()) + 60
HEAD = 260
rows = []
for s in SCALES:
    rows.append(('h', s, 70))
    for W in WEIGHTS: rows.append(('b', (s, W), max(blocks[(s, th, W)].height for th in THEMES) + 30))
H = HEAD + sum(r[2] for r in rows) + 40
S = Image.new('RGB', (colw * 2 + 40, H), (246, 246, 246)); d = ImageDraw.Draw(S)
S.paste((24, 24, 24), (colw + 20, HEAD - 70, colw * 2 + 40, H))
d.text((30, 24), 'Icon line weight: 1 px (today) · 1.5 px · 2 px, at Windows scaling 100 / 125 / 150 %, light and dark', font=f_title, fill=(20, 20, 20))
leg = ['Every block is the real app (left toolbar cut in two, top bar and style bar) at the true screen pixels of that scaling: look at it at 100 % zoom, not scaled.',
       'Under the bars: seven telling icons enlarged (nearest neighbour, every screen pixel a square), then the Align menu and the Text menu\'s alignment icons.',
       'Only the line width was changed for the sheet (no change to the app). 2 px set: lines moved onto whole pixels (as a redraw would); thin reference lines stay 1 px (Figma\'s way).',
       'Red underline: at 2 px this icon\'s details run together, it would need a new shape.   Orange underline: an icon drawn in screen pixels per scaling, shown as it is (none in these bars).']
for i, t in enumerate(leg): d.text((30, 86 + i * 30), t, font=F(22), fill=(60, 60, 60))
d.text((30, HEAD - 56), 'LIGHT', font=f_head, fill=(20, 20, 20)); d.text((colw + 50, HEAD - 56), 'DARK', font=f_head, fill=(235, 235, 235))
y = HEAD
for r in rows:
    if r[0] == 'h':
        d.text((30, y + 22), 'Windows scaling %d %%' % round(r[1] * 100), font=f_head, fill=(37, 99, 235))
        d.text((colw + 50, y + 22), 'Windows scaling %d %%' % round(r[1] * 100), font=f_head, fill=(96, 150, 255))
        d.line([(30, y + 64), (colw - 20, y + 64)], fill=(200, 200, 200), width=2); d.line([(colw + 50, y + 64), (colw * 2 + 20, y + 64)], fill=(70, 70, 70), width=2)
    else:
        s, W = r[1]
        S.paste(blocks[(s, 'light', W)], (30, y + 6)); S.paste(blocks[(s, 'dark', W)], (colw + 50, y + 6))
    y += r[2]
out = os.path.join(HERE, 'icon-weight-sheet.png'); S.save(out, optimize=True)
print(out, S.size)
