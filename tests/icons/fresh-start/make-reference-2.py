# master chat, 2026-11-23: a first group of the app's other icons as clean vector shapes (no pixel grid in them), one sheet
import io, sys
OUT = sys.argv[1]
INK, GREY, RED, GREEN, PINK, WHITE = '#1e1e1e', '#b3b3b3', '#dc2626', '#16a34a', '#c026d3', '#ffffff'
S = 'fill="none" stroke="%s" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10"' % INK
FADE = [0.18, 0.25, 0.34, 0.45, 0.59, 0.77, 1]

def opacity():
    o = []
    for j in range(4):
        for i in range(4):
            o.append('<rect x="%d" y="%d" width="2" height="2" fill="%s" fill-opacity="%s" stroke="none"/>' % (1 + 3 * i, 1 + 3 * j, INK, FADE[i + j]))
    return ''.join(o)

# id, name, size, where it is shown, colour roles, body
ICONS = [
 ('opacity', 'Opacity', 13, 'number field', 'ink in 7 steps',
  opacity()),
 ('angle', 'Angle', 13, 'number field', 'ink',
  '<path stroke-linejoin="round" d="M11.5 10.5H1.5L9.5 2.5"/><path d="M7 10.5A5.5 5.5 0 0 0 5.389 6.611"/>'),
 ('corner-radius', 'Corner radius', 13, 'number field', 'ink',
  '<path d="M2.5 11.5V6.5A4 4 0 0 1 6.5 2.5H11.5"/>'),
 ('middle-click', 'Middle-click', 12, 'help text', 'ink',
  '<rect x="3" y="0.5" width="6" height="11" rx="3"/><rect x="5.5" y="2" width="1" height="2.5" fill="%s" stroke="none"/>' % INK),
 ('hatch', 'Hatch', 16, 'style bar', 'ink',
  '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 5.5L5.5 2.5M2.5 9.5L9.5 2.5M2.5 13.5L13.5 2.5M6.5 13.5L13.5 6.5M10.5 13.5L13.5 10.5"/>'),
 ('shadow', 'Shadow', 16, 'style bar', 'ink, cover, shade',
  '<rect x="5" y="5" width="10" height="10" fill="%s" fill-opacity="0.45" stroke="none"/><rect x="2.5" y="2.5" width="9" height="9" fill="%s"/>' % (INK, WHITE)),
 ('copy-style', 'Copy style', 16, 'style bar', 'ink, cover, grey',
  '<path d="M3.5 9.5H12.5V14.5L10.25 12.5L8 14.5L5.75 12.5L3.5 14.5Z" fill="%s"/>'
  '<rect x="3.5" y="6.5" width="9" height="3" fill="%s"/>'
  '<path d="M6.5 6.5V3A1.5 1.5 0 0 1 9.5 3V6.5" fill="%s"/>' % (GREY, WHITE, WHITE)),
 ('to-front', 'Bring to the front', 16, 'style bar', 'ink, cover, grey',
  '<rect x="1.5" y="1.5" width="7" height="7" fill="%s"/><rect x="4.5" y="4.5" width="7" height="7" fill="%s"/><rect x="7.5" y="7.5" width="7" height="7" fill="%s"/>' % (WHITE, WHITE, GREY)),
 ('align-left', 'Align left edges', 16, 'style bar, menu', 'ink, grey',
  '<path d="M2.5 1.5V14.5"/><rect x="4.5" y="3.5" width="9" height="3" fill="%s"/><rect x="4.5" y="9.5" width="5" height="3" fill="%s"/>' % (GREY, GREY)),
 ('arrowheads-both', 'Arrowheads at both ends', 16, 'style bar', 'ink',
  '<path d="M2.5 8H13.5"/><path d="M5.5 5L2.5 8L5.5 11M10.5 5L13.5 8L10.5 11"/>'),
 ('lock', 'Lock', 16, 'style bar', 'ink',
  '<rect x="3.5" y="7.5" width="9" height="7" rx="1"/><path d="M5.5 7.5V5A2.5 2.5 0 0 1 10.5 5V7.5"/>'),
 ('keep-proportions', 'Keep the proportions', 16, 'style bar', 'ink',
  '<path d="M8.085 5.087L9.273 3.899A2 2 0 0 1 12.101 6.727L10.913 7.915M7.915 10.913L6.727 12.101A2 2 0 0 1 3.899 9.273L5.087 8.085"/><path d="M6.5 9.5L9.5 6.5"/>'),
 ('search', 'Search', 16, 'Keyboard shortcuts window', 'ink',
  '<circle cx="7" cy="7" r="4.5"/><path d="M10.182 10.182L13.5 13.5"/>'),
 ('group', 'Group', 16, 'style bar', 'ink',
  '<path stroke-dasharray="2 2" d="M1 1.5H15M1 14.5H15M1.5 1V15M14.5 1V15"/><rect x="4.5" y="4.5" width="4" height="4"/><circle cx="10.5" cy="10.5" r="2.25"/>'),
 ('mirror', 'Mirror left - right', 16, 'style bar', 'ink, grey',
  '<path stroke-dasharray="3 2" d="M8 1.5V14.5"/><path stroke-linejoin="round" d="M6 4.5V12.5H2Z" fill="%s"/><path stroke-linejoin="round" d="M10 4.5V12.5H14Z"/>' % GREY),
 ('rotate-by-reference', 'Rotate by reference', 16, 'style bar', 'ink',
  '<path d="M2.5 8A5.5 5.5 0 1 1 8 13.5"/><path d="M10 11.5L8 13.5L10 15.5"/><rect x="7" y="7" width="2" height="2" fill="%s" stroke="none"/>' % INK),
 ('screw-conveyor', 'Screw conveyor', 20, 'left toolbar', 'ink',
  '<rect x="7.5" y="6.5" width="11" height="7"/><path d="M9.5 13.5L11.5 6.5M12.5 13.5L14.5 6.5M15.5 13.5L17.5 6.5"/>'
  '<rect x="6" y="9" width="1.5" height="2" fill="%s" stroke="none"/><circle cx="3.5" cy="10" r="2.5"/>' % INK),
 ('snap-point', 'Snap point', 20, 'left toolbar', 'ink, pink',
  '<path d="M2.5 7.5H7.5M13.5 13.5V18.5"/><circle stroke="%s" cx="13.5" cy="7.5" r="3.5"/><path stroke="%s" d="M13.5 2.5V12.5M8.5 7.5H18.5"/>' % (PINK, PINK)),
]

COLS, CW, CH, K = 6, 290, 330, 8
rows = (len(ICONS) + COLS - 1) // COLS
W, H = COLS * CW, rows * CH + 110
o = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" font-family="Segoe UI, Arial, sans-serif">' % (W, H, W, H),
     '<!-- %d more icons as plain vector shapes. Each icon is its own nested <svg> with its own box (viewBox 0 0 20 20, 0 0 16 16, 0 0 13 13 or 0 0 12 12, in CSS pixels), shown here 8 times enlarged. The shapes are ideal outlines: not fitted to any pixel grid. data-roles names the colours of its parts. -->' % len(ICONS),
     '<rect width="%d" height="%d" fill="#ffffff"/>' % (W, H)]
for i, (iid, name, size, where, roles, body) in enumerate(ICONS):
    x, y = (i % COLS) * CW, (i // COLS) * CH
    px = size * K
    o.append('<svg id="%s" data-roles="%s" x="%d" y="%d" width="%d" height="%d" viewBox="0 0 %d %d" %s>%s</svg>' % (iid, roles, x + (CW - px) // 2, y + 30 + (160 - px) // 2, px, px, size, size, S, body))
    o.append('<text x="%d" y="%d" font-size="20" text-anchor="middle" fill="#000000">%d. %s</text>' % (x + CW // 2, y + 232, i + 27, name))
    o.append('<text x="%d" y="%d" font-size="16" text-anchor="middle" fill="#6e6e6e">%d x %d px, %s</text>' % (x + CW // 2, y + 256, size, size, where))
    o.append('<text x="%d" y="%d" font-size="16" text-anchor="middle" fill="#6e6e6e">%s</text>' % (x + CW // 2, y + 278, roles))
o.append('<text x="20" y="%d" font-size="16" fill="#6e6e6e">Each icon is a plain vector shape in its own box, shown 8 times enlarged. Under each: its size, where the app shows it, the colours of its parts.</text>' % (rows * CH + 40))
o.append('<text x="20" y="%d" font-size="16" fill="#6e6e6e">ink: the button colour. grey: the soft grey fill. cover: filled with the background behind the icon, hiding what lies under it. shade: ink at 45 %%. pink: the snap-point colour.</text>' % (rows * CH + 66))
o.append('</svg>')
io.open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
print(len(ICONS), W, H)
