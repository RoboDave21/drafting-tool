# master chat, 2026-11-22: the 26 bar icons as clean vector shapes (no pixel grid in them), one sheet for other AIs
import io, sys
OUT = sys.argv[1]
INK, GREY, RED, GREEN, WHITE = '#1e1e1e', '#b3b3b3', '#dc2626', '#16a34a', '#ffffff'
S = 'fill="none" stroke="%s" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10"' % INK
R = 'stroke-linecap="round" stroke-linejoin="round"'

ICONS = [
 ('select', 'Select', 20,
  '<path d="M5.5 2.5V15.5L8.5 12.5L10.5 16.5L12.5 15.5L10.5 11.5H14.5Z"/>'),
 ('edit-points', 'Edit points', 20,
  '<path d="M4 16C4 9.5 9.5 4 16 4"/>'
  '<rect x="2.5" y="14.5" width="3" height="3" fill="%s"/><rect x="14.5" y="2.5" width="3" height="3" fill="%s"/>'
  '<path d="M9.5 9L17 14L13.8 14.7L15.7 18.1L14.2 18.9L12.3 15.5L9.5 17.8Z" fill="%s" stroke="none"/>' % (WHITE, WHITE, INK)),
 ('move-view', 'Move the view', 20,
  '<g %s><path d="M5.5 10.5V6A1.5 1.5 0 0 1 8.5 6V4.5A1.5 1.5 0 0 1 11.5 4.5V5A1.5 1.5 0 0 1 14.5 5V7A1.5 1.5 0 0 1 17.5 7V12A5.5 5.5 0 0 1 12 17.5'
  'C10 17.5 7.6 16.7 6.4 15.5L2.8 11.9A1.45 1.45 0 0 1 4.85 9.85Z"/>'
  '<path d="M8.5 6V10M11.5 5V10M14.5 7V10"/></g>' % R),
 ('rectangle', 'Rectangle', 20, '<rect x="3.5" y="5.5" width="13" height="9"/>'),
 ('circle', 'Circle', 20, '<circle cx="10" cy="10" r="7"/>'),
 ('triangle', 'Triangle', 20, '<path d="M10 3.5L17.5 16.5H2.5Z"/>'),
 ('revision-cloud', 'Revision cloud', 20,
  '<path stroke-linejoin="round" d="M4 6A2 2 0 0 1 8 6A2 2 0 0 1 12 6A2 2 0 0 1 16 6A2 2 0 0 1 16 10A2 2 0 0 1 16 14A2 2 0 0 1 12 14A2 2 0 0 1 8 14A2 2 0 0 1 4 14A2 2 0 0 1 4 10A2 2 0 0 1 4 6Z"/>'),
 ('line', 'Line', 20, '<path d="M3.5 16.5L16.5 3.5"/>'),
 ('polyline', 'Polyline', 20,
  '<path d="M2.5 16.5L6.5 6.5L12.5 13.5L17.5 3"/>'
  '<rect x="4.5" y="4.5" width="4" height="4" fill="%s"/><rect x="10.5" y="11.5" width="4" height="4" fill="%s"/>' % (WHITE, WHITE)),
 ('arrow', 'Arrow', 20, '<path d="M3.5 16.5L16.5 3.5"/><path d="M10.5 3.5H16.5V9.5"/>'),
 ('bent-line', 'Bent line', 20, '<path d="M3.5 16.5C3.5 8.5 8.5 3.5 16.5 3.5"/>'),
 ('freehand-line', 'Freehand line', 20, '<path d="M3.5 16C4.5 11 5.5 7.5 7.5 7.5S10.5 12.5 12.5 12.5S15.5 9 16.5 4"/>'),
 ('pipe', 'Pipe', 20,
  '<path d="M17.5 2.5H12.5A10 10 0 0 0 2.5 12.5V17.5H10.5V12.5A2 2 0 0 1 12.5 10.5H17.5Z"/>'
  '<path d="M19 6.5H12.5A6 6 0 0 0 6.5 12.5V19" stroke-dasharray="5.208 1.2 1 1.2"/>'),
 ('belt-conveyor', 'Belt conveyor', 20,
  '<rect x="2.5" y="6.5" width="15" height="7"/><path d="M5.5 5V15M14.5 5V15"/>'
  '<path d="M8.5 8L11.5 10L8.5 12Z" fill="%s" stroke="none"/>' % INK),
 ('text', 'Text', 20, '<path d="M3.5 3.5H16.5V6.5H11.5V16.5H8.5V6.5H3.5Z" fill="%s"/>' % GREY),
 ('callout', 'Callout', 20,
  '<circle cx="12.5" cy="7.5" r="4.5"/><path d="M9.318 10.682L5.5 14.5"/>'
  '<path %s d="M11.3 6.4L12.6 5.2V9.9"/>'
  '<rect x="3" y="14" width="3" height="3" fill="%s" stroke="none"/>' % (R, INK)),
 ('dimension', 'Dimension', 20, '<path d="M2.5 5.5V15.5M17.5 5.5V15.5M2.5 10.5H17.5"/><path d="M6 7.5L3 10.5L6 13.5M14 7.5L17 10.5L14 13.5"/>'),
 ('construction-line', 'Construction line', 20,
  '<path stroke="%s" d="M1.5 16.5L17.5 4.5"/><circle cx="5" cy="13.875" r="1.75" fill="%s" stroke="none"/>' % (RED, INK)),
 ('undo', 'Undo', 18, '<path d="M3.5 6.5H10.5A4 4 0 0 1 10.5 14.5H8"/><path d="M6.5 3.5L3.5 6.5L6.5 9.5"/>'),
 ('redo', 'Redo', 18, '<path d="M13.405 12.974A5.621 5.621 0 1 1 12.775 5.775L14.5 7.5"/><path d="M14.5 3.5V7.5H10.5"/>'),
 ('snap', 'Snap (magnet)', 16,
  '<path d="M3.5 2.5V8A4.5 4.5 0 0 0 12.5 8V2.5H9.5V8A1.5 1.5 0 0 1 6.5 8V2.5Z"/><path d="M3.5 5.5H6.5M9.5 5.5H12.5"/>'),
 ('grid', 'Grid', 16, '<rect x="2" y="2" width="12" height="12"/><path d="M6 2V14M10 2V14M2 6H14M2 10H14"/>'),
 ('axes', 'Axes', 16,
  '<path stroke="%s" d="M3 12.5H13.5M11.5 10.5L13.5 12.5L11.5 14.5"/><path stroke="%s" d="M3.5 12V2.5M1.5 4.5L3.5 2.5L5.5 4.5"/>' % (RED, GREEN)),
 ('zero-point', 'Zero point', 16, '<circle cx="8" cy="8" r="3.5"/><path d="M8 1V4.5M8 11.5V15M1 8H4.5M11.5 8H15"/>'),
 ('measure', 'Measure', 16, '<path d="M1.5 11.5L11.5 1.5L14.5 4.5L4.5 14.5Z"/><path d="M4.5 8.5L6 10M7 6L8 7M9.5 3.5L11 5"/>'),
 ('settings', 'Settings', 16,
  '<g transform="translate(-0.5 -0.5)"><path d="M13.399 7.5L15.5 7.5L15.5 9.5L13.399 9.5A5 5 0 0 1 12.891 10.891L14.5 12.5L12.5 14.5L10.891 12.891A5 5 0 0 1 9.5 13.399L9.5 15.5L7.5 15.5L7.5 13.399A5 5 0 0 1 6.109 12.891L4.5 14.5L2.5 12.5L4.109 10.891A5 5 0 0 1 3.601 9.5L1.5 9.5L1.5 7.5L3.601 7.5A5 5 0 0 1 4.109 6.109L2.5 4.5L4.5 2.5L6.109 4.109A5 5 0 0 1 7.5 3.601L7.5 1.5L9.5 1.5L9.5 3.601A5 5 0 0 1 10.891 4.109L12.5 2.5L14.5 4.5L12.891 6.109A5 5 0 0 1 13.399 7.5Z"/><circle cx="8.5" cy="8.5" r="2"/></g>'),
]

COLS, CW, CH, K = 7, 280, 300, 8
rows = (len(ICONS) + COLS - 1) // COLS
W, H = COLS * CW, rows * CH + 70
o = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" font-family="Segoe UI, Arial, sans-serif">' % (W, H, W, H),
     '<!-- 26 toolbar icons as plain vector shapes. Each icon is its own nested <svg> with its own box (viewBox 0 0 20 20, 0 0 18 18 or 0 0 16 16, in CSS pixels), shown here 8 times enlarged. The shapes are ideal outlines: not fitted to any pixel grid. -->',
     '<rect width="%d" height="%d" fill="#ffffff"/>' % (W, H)]
for i, (iid, name, size, body) in enumerate(ICONS):
    x, y = (i % COLS) * CW, (i // COLS) * CH
    px = size * K
    o.append('<svg id="%s" x="%d" y="%d" width="%d" height="%d" viewBox="0 0 %d %d" %s>%s</svg>' % (iid, x + (CW - px) // 2, y + 30 + (160 - px) // 2, px, px, size, size, S, body))
    o.append('<text x="%d" y="%d" font-size="20" text-anchor="middle" fill="#000000">%d. %s</text>' % (x + CW // 2, y + 232, i + 1, name))
    o.append('<text x="%d" y="%d" font-size="16" text-anchor="middle" fill="#6e6e6e">%d x %d px</text>' % (x + CW // 2, y + 256, size, size))
o.append('<text x="20" y="%d" font-size="16" fill="#6e6e6e">Each icon is a plain vector shape in its own box, shown 8 times enlarged. 1 to 18: left toolbar. 19 to 26: top bar.</text>' % (rows * CH + 40))
o.append('</svg>')
io.open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
print(len(ICONS), W, H)
