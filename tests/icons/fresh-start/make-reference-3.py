# master chat, 2026-11-23: the app's remaining 102 icons as clean vector shapes (no pixel grid in them), five sheets
# python make-reference-3.py <folder>  ->  icons-reference-3.svg ... icons-reference-7.svg
import io, sys, os, math
OUT = sys.argv[1]
INK, GREY, RED, GREEN, PINK, WHITE, LIVE = '#1e1e1e', '#b3b3b3', '#dc2626', '#16a34a', '#c026d3', '#ffffff', '#2563eb'
S = 'fill="none" stroke="%s" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10"' % INK
RJ = 'stroke-linejoin="round"'
R = 'stroke-linecap="round" stroke-linejoin="round"'
FI = 'fill="%s" stroke="none"' % INK
G, C, L = 'fill="%s"' % GREY, 'fill="%s"' % WHITE, 'fill="%s"' % LIVE

def cloud(x0, x1, y0, y1, nx, ny):
    rx, ry = (x1 - x0) / nx / 2.0, (y1 - y0) / ny / 2.0
    d = 'M%g %g' % (x0, y0)
    for i in range(1, nx + 1): d += 'A%g %g 0 0 1 %g %g' % (rx, rx, x0 + 2 * rx * i, y0)
    for i in range(1, ny + 1): d += 'A%g %g 0 0 1 %g %g' % (ry, ry, x1, y0 + 2 * ry * i)
    for i in range(1, nx + 1): d += 'A%g %g 0 0 1 %g %g' % (rx, rx, x1 - 2 * rx * i, y1)
    for i in range(1, ny + 1): d += 'A%g %g 0 0 1 %g %g' % (ry, ry, x0, y1 - 2 * ry * i)
    return '<path %s d="%sZ"/>' % (RJ, d)

def eyedropper():
    # drawn upright about the middle of a 16 box (rubber cap on top, a collar, the glass tube, a thin nozzle), then turned 45 degrees
    c = math.cos(math.pi / 4)
    def t(x, y): return '%.3f %.3f' % (8 + (x - 8) * c - (y - 8) * c, 8 + (x - 8) * c + (y - 8) * c)
    cap = 'M%sL%sA2.5 2.5 0 0 1 %sL%s' % (t(5.5, 5.5), t(5.5, 3.5), t(10.5, 3.5), t(10.5, 5.5))
    collar = 'M%sL%s' % (t(4.5, 5.5), t(11.5, 5.5))
    tube = 'M%sL%sL%sL%sL%sM%sL%s' % (t(6.5, 5.5), t(6.5, 10.5), t(8, 12.5), t(9.5, 10.5), t(9.5, 5.5), t(8, 12.5), t(8, 15))
    return '<path d="%s"/><path d="%s"/><path d="%s"/>' % (cap, tube, collar)


def blur(i, sd): return '<defs><filter id="%s" x="-50%%" y="-50%%" width="200%%" height="200%%"><feGaussianBlur stdDeviation="%s"/></filter></defs>' % (i, sd)

LINE = '<path d="M2.5 8H13.5"/>'
DOTS = '<path stroke-dasharray="1 2" d="M1.5 8H5.5M10.5 8H14.5"/>'
PLUS = '<path d="M15.5 8V13M13 10.5H18"/>'

# id, name, size, where it is shown, colour roles, body
G3 = ('The style bar: lines, text, order, arrange, modify', [
 ('no-line', 'No line', 18, 'style bar', 'ink', '<circle cx="9" cy="9" r="5.5"/><path d="M5.111 12.889L12.889 5.111"/>'),
 ('line-solid', 'Line style: solid', 16, 'style bar', 'ink', '<rect x="1" y="7" width="14" height="2" %s/>' % FI),
 ('line-dashed', 'Line style: dashed', 16, 'style bar', 'ink', '<rect x="0" y="7" width="4" height="2" %s/><rect x="6" y="7" width="4" height="2" %s/><rect x="12" y="7" width="4" height="2" %s/>' % (FI, FI, FI)),
 ('line-dotted', 'Line style: dotted', 16, 'style bar', 'ink', ''.join('<rect x="%d" y="7" width="2" height="2" %s/>' % (x, FI) for x in (1, 5, 9, 13))),
 ('arrowheads-none', 'No arrowheads', 16, 'style bar', 'ink', LINE),
 ('arrowhead-start', 'Arrowhead at the start', 16, 'style bar', 'ink', LINE + '<path d="M5.5 5L2.5 8L5.5 11"/>'),
 ('arrowhead-end', 'Arrowhead at the end', 16, 'style bar', 'ink', LINE + '<path d="M10.5 5L13.5 8L10.5 11"/>'),
 ('text-style', 'Text style', 16, 'style bar', 'ink, live',
  '<path %s d="M3.5 10.5L8 1.5L12.5 10.5M5 7.5H11"/><rect x="2.5" y="12.5" width="11" height="3" %s/>' % (RJ, L)),
 ('dropdown-arrow', 'Open a list', 14, 'in a field of the style bar', 'ink', '<path d="M4 5.5L7 8.5L10 5.5"/>'),
 ('to-back', 'Send to the back', 16, 'style bar', 'ink, cover, grey',
  '<rect x="1.5" y="1.5" width="7" height="7" %s/><rect x="4.5" y="4.5" width="7" height="7" %s/><rect x="7.5" y="7.5" width="7" height="7" %s/>' % (G, C, C)),
 ('backward', 'One step back', 16, 'style bar', 'ink, cover, grey',
  '<rect x="2.5" y="2.5" width="7" height="7" %s/><rect x="5.5" y="5.5" width="8" height="8" %s/>' % (G, C)),
 ('forward', 'One step forward', 16, 'style bar', 'ink, cover, grey',
  '<rect x="2.5" y="2.5" width="8" height="8" %s/><rect x="6.5" y="6.5" width="7" height="7" %s/>' % (C, G)),
 ('mirror-top-bottom', 'Mirror top - bottom', 16, 'style bar', 'ink, grey',
  '<path stroke-dasharray="3 2" d="M1.5 8H14.5"/><path %s d="M4.5 6H12.5V2Z" %s/><path %s d="M4.5 10H12.5V14Z"/>' % (RJ, G, RJ)),
 ('ungroup', 'Ungroup', 16, 'style bar', 'ink',
  '<path d="M9 1.5H11M12 1.5H14.5V4M14.5 5V7M7 14.5H5M4 14.5H1.5V12M1.5 11V9"/><rect x="1.5" y="1.5" width="5" height="5"/><circle cx="11.5" cy="11.5" r="3"/>'),
 ('combine', 'Combine (unite)', 16, 'style bar, menu', 'ink, grey', '<path d="M2.5 2.5H9.5V6.5H13.5V13.5H6.5V9.5H2.5Z" %s/>' % G),
 ('array', 'Array', 16, 'style bar', 'ink, grey',
  '<rect x="2.5" y="2.5" width="4" height="4" %s/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><rect x="9.5" y="9.5" width="4" height="4"/>' % G),
 ('cut', 'Cut', 16, 'style bar', 'ink',
  '<path d="M5.5 1.5V14.5M1.5 10.5H5.5"/><path stroke-dasharray="2 1" d="M7 10.5H15"/><path d="M8.5 2.5L12.5 6.5M12.5 2.5L8.5 6.5"/>'),
 ('extend', 'Extend', 16, 'style bar', 'ink',
  '<path d="M14.5 1.5V14.5M1.5 8.5H4.5"/><path stroke-dasharray="2 1" d="M6 8.5H12"/><path d="M10.5 5.5L13.5 8.5L10.5 11.5"/>'),
 ('offset', 'Offset', 16, 'style bar', 'ink',
  '<path d="M2.5 14V2.5H14"/><path d="M5.5 8V5.5H8M5.5 9V11M5.5 12V14M9 5.5H11M12 5.5H14"/>'),
 ('resize', 'Resize', 16, 'style bar, menu', 'ink',
  '<path stroke-dasharray="2 1" d="M1 1.5H15M14.5 1V15M1.5 1V6M10 14.5H15"/><rect x="1.5" y="8.5" width="6" height="6"/><path d="M7.5 8.5L12.5 3.5"/><path d="M9.5 3.5H12.5V6.5"/>'),
])

G4 = ('The Image / PDF bar, the Text menu, small menus and fields', [
 ('crop', 'Crop', 16, 'Image / PDF bar', 'ink', '<path d="M4.5 1.5V11.5H14.5M1.5 4.5H11.5V14.5"/>'),
 ('cut-out', 'Cut out', 16, 'Image / PDF bar', 'ink',
  '<circle cx="4.5" cy="12.5" r="2.25"/><circle cx="11.5" cy="12.5" r="2.25"/><path d="M5.5 10.5L13.5 2.5M10.5 10.5L2.5 2.5"/>'),
 ('background', 'Background (see-through)', 16, 'Image / PDF bar', 'ink',
  '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/>' + ''.join('<rect x="%d" y="%d" width="4" height="4" %s/>' % (x, y, FI) for x, y in ((2, 2), (10, 2), (6, 6), (2, 10), (10, 10)))),
 ('line-colours', 'Line colours', 16, 'Image / PDF bar', 'ink', '<path %s d="M1.5 12.5L4.5 6.5L6.5 10.5L10.5 2.5L14.5 10.5"/>' % RJ),
 ('fill-areas', 'Fill areas', 16, 'Image / PDF bar', 'ink, live', '<rect x="2.5" y="2.5" width="11" height="11" rx="2" %s/>' % L),
 ('text-left', 'Align text left', 16, 'Text menu', 'ink', '<path d="M2.5 3.5H13.5M2.5 6.5H9.5M2.5 9.5H13.5M2.5 12.5H9.5"/>'),
 ('text-centre', 'Centre text', 16, 'Text menu', 'ink', '<path d="M2.5 3.5H13.5M4.5 6.5H11.5M2.5 9.5H13.5M4.5 12.5H11.5"/>'),
 ('text-right', 'Align text right', 16, 'Text menu', 'ink', '<path d="M2.5 3.5H13.5M6.5 6.5H13.5M2.5 9.5H13.5M6.5 12.5H13.5"/>'),
 ('text-top', 'Text at the top', 16, 'Text menu', 'ink', '<rect x="1.5" y="1.5" width="13" height="13" rx="2"/><path d="M4 4.5H12M4 6.5H12"/>'),
 ('text-middle', 'Text in the middle', 16, 'Text menu', 'ink', '<rect x="1.5" y="1.5" width="13" height="13" rx="2"/><path d="M4 7H12M4 9H12"/>'),
 ('text-bottom', 'Text at the bottom', 16, 'Text menu', 'ink', '<rect x="1.5" y="1.5" width="13" height="13" rx="2"/><path d="M4 9.5H12M4 11.5H12"/>'),
 ('free-crop', 'Crop to a free shape', 16, 'menu', 'ink',
  '<path d="M2.5 7.5L6.5 3.5L12.5 6.5V9.5L8.5 13.5L4.5 11.5Z"/><rect x="1" y="6" width="3" height="3" %s/>' % FI),
 ('show-all', 'Show everything again', 16, 'menu', 'ink', '<rect x="2" y="2" width="12" height="12" rx="2"/><path d="M5 8H11M8 5V11"/>'),
 ('black-white', 'Black and white', 13, 'number field', 'ink',
  '<path d="M6.5 1.5A5 5 0 0 1 6.5 11.5Z" %s/><circle cx="6.5" cy="6.5" r="5"/>' % FI),
 ('line-thickness', 'Line thickness', 13, 'number field', 'ink', '<rect x="1" y="5" width="11" height="3" %s/>' % FI),
 ('trash', 'Clear', 16, 'menu', 'ink', '<path d="M2.5 4.5H13.5M6.5 4.5V2.5H9.5V4.5M4.5 4.5V13.5H11.5V4.5M6.5 7V12M9.5 7V12"/>'),
 ('gap', 'Close gaps', 13, 'number field', 'ink', '<path d="M0.5 6.5H4.5M8.5 6.5H12.5M4.5 3.5V9.5M8.5 3.5V9.5"/>'),
 ('resize-by-factor', 'Resize by a factor', 16, 'menu', 'ink, grey',
  '<rect x="1.5" y="9.5" width="5" height="5" %s/><path d="M1.5 9.5V6.5H9.5V14.5H6.5"/><path d="M10.5 0.5L14.5 4.5M14.5 0.5L10.5 4.5"/>' % G),
 ('plan-scale', 'Plan scale', 16, 'menu', 'ink',
  '<rect x="1.5" y="5.5" width="12" height="3"/><path d="M4.5 5.5V8.5M7.5 5.5V8.5M10.5 5.5V8.5M1.5 11.5V14.5M13.5 11.5V14.5M1.5 13.5H13.5"/>'),
])

SH = '<rect x="%s" y="%s" width="9" height="9" rx="1" %s/>'
G5 = ('The menus Align, Combine, Revision cloud, Shadow', [
 ('align-centres', 'Align centres', 16, 'Align menu', 'ink, grey',
  '<rect x="3.5" y="3.5" width="10" height="3" %s/><rect x="5.5" y="9.5" width="6" height="3" %s/><path d="M8.5 1.5V14.5"/>' % (G, G)),
 ('align-right', 'Align right edges', 16, 'Align menu', 'ink, grey',
  '<rect x="2.5" y="3.5" width="9" height="3" %s/><rect x="6.5" y="9.5" width="5" height="3" %s/><path d="M13.5 1.5V14.5"/>' % (G, G)),
 ('align-top', 'Align top edges', 16, 'Align menu', 'ink, grey',
  '<rect x="3.5" y="4.5" width="3" height="9" %s/><rect x="9.5" y="4.5" width="3" height="5" %s/><path d="M1.5 2.5H14.5"/>' % (G, G)),
 ('align-middles', 'Align middles', 16, 'Align menu', 'ink, grey',
  '<rect x="3.5" y="3.5" width="3" height="10" %s/><rect x="9.5" y="5.5" width="3" height="6" %s/><path d="M1.5 8.5H14.5"/>' % (G, G)),
 ('align-bottom', 'Align bottom edges', 16, 'Align menu', 'ink, grey',
  '<rect x="3.5" y="2.5" width="3" height="9" %s/><rect x="9.5" y="6.5" width="3" height="5" %s/><path d="M1.5 13.5H14.5"/>' % (G, G)),
 ('distribute-across', 'Same gaps, left to right', 16, 'Align menu', 'ink, grey', ''.join('<rect x="%s" y="3.5" width="2" height="9" %s/>' % (x, G) for x in ('1.5', '6.5', '11.5'))),
 ('distribute-down', 'Same gaps, top to bottom', 16, 'Align menu', 'ink, grey', ''.join('<rect x="3.5" y="%s" width="9" height="2" %s/>' % (y, G) for y in ('1.5', '6.5', '11.5'))),
 ('minus-front', 'Minus front', 16, 'Combine menu', 'ink, grey',
  '<path d="M2.5 2.5H9.5V6.5H6.5V9.5H2.5Z" %s/><path stroke-dasharray="2 1" d="M6 6.5H14M6 13.5H14M6.5 6V14M13.5 6V14"/>' % G),
 ('intersect', 'Intersect', 16, 'Combine menu', 'ink, grey',
  '<path stroke-dasharray="2 1" d="M2 2.5H10M2 9.5H10M2.5 2V10M9.5 2V10M6 6.5H14M6 13.5H14M6.5 6V14M13.5 6V14"/><rect x="6.5" y="6.5" width="3" height="3" %s/>' % G),
 ('exclude', 'Exclude', 16, 'Combine menu', 'ink, grey', '<path d="M2.5 2.5H9.5V6.5H6.5V9.5H2.5ZM9.5 6.5H13.5V13.5H6.5V9.5H9.5Z" %s/>' % G),
 ('divide', 'Divide', 16, 'Combine menu', 'ink, grey',
  '<rect x="2.5" y="2.5" width="7" height="7"/><rect x="6.5" y="6.5" width="7" height="7"/><rect x="6.5" y="6.5" width="3" height="3" %s/>' % G),
 ('join-lines', 'Join lines', 16, 'Combine menu', 'ink',
  '<path d="M2.5 12.5L5.5 6.5H10.5L14.5 2.5"/><rect x="7" y="5" width="3" height="3" %s/><path stroke-dasharray="2 1" d="M3 14.5H14"/>' % FI),
 ('cloud-small', 'Revision cloud: small bumps', 16, 'Cloud menu', 'ink', cloud(3, 13, 5, 11, 5, 3)),
 ('cloud-medium', 'Revision cloud: medium bumps', 16, 'menu, right-click menu', 'ink', cloud(3.5, 12.5, 5, 11, 3, 2)),
 ('cloud-large', 'Revision cloud: large bumps', 16, 'Cloud menu', 'ink', cloud(4, 12, 5.5, 10.5, 2, 1)),
 ('shadow-none', 'Shadow: none', 16, 'Shadow menu', 'ink', SH % ('3.5', '3.5', 'fill="none"')),
 ('shadow-soft', 'Shadow: soft', 16, 'Shadow menu', 'ink, cover, soft shade',
  blur('b1', '1.1') + '<rect x="5" y="5" width="10" height="10" rx="1" fill="%s" fill-opacity="0.55" stroke="none" filter="url(#b1)"/>' % INK + SH % ('2.5', '2.5', C)),
 ('shadow-hard', 'Shadow: hard', 16, 'Shadow menu', 'ink, cover, shade',
  '<rect x="5" y="5" width="10" height="10" rx="1" fill="%s" fill-opacity="0.45" stroke="none"/>' % INK + SH % ('2.5', '2.5', C)),
 ('shadow-glow', 'Shadow: glow', 16, 'Shadow menu', 'ink, cover, soft shade',
  blur('b2', '1.1') + '<rect x="2" y="2" width="12" height="12" rx="1.5" fill="%s" fill-opacity="0.95" stroke="none" filter="url(#b2)"/>' % INK + SH % ('3.5', '3.5', C)),
 ('hatch-spacing', 'Hatch spacing', 13, 'number field', 'ink', '<path d="M1.5 6.5H11.5"/><path d="M4 4L1.5 6.5L4 9M9 4L11.5 6.5L9 9"/>'),
])

G6 = ('The menus Arrowheads, Shapes, Conveyor', [
 ('head-filled', 'Arrowhead: filled', 16, 'arrowhead menus', 'ink', '<path d="M1.5 8H9"/><path d="M9 5.5L14 8L9 10.5Z" %s/>' % FI),
 ('head-open', 'Arrowhead: open', 16, 'arrowhead menus', 'ink', '<path d="M1.5 8H13.5"/><path d="M10.5 5L13.5 8L10.5 11"/>'),
 ('head-dot', 'Arrowhead: dot', 16, 'arrowhead menus', 'ink', '<path d="M1.5 8H10"/><circle cx="12.5" cy="8" r="2.5" %s/>' % FI),
 ('circle-16', 'Circle (small)', 16, 'menu, right-click menu', 'ink', '<circle cx="8" cy="8" r="5.5"/>'),
 ('oval-16', 'Oval (small)', 16, 'Shapes menu', 'ink', '<ellipse cx="8" cy="8" rx="6.5" ry="4.5"/>'),
 ('rectangle-16', 'Rectangle (small)', 16, 'menu, right-click menu', 'ink', '<rect x="2.5" y="4.5" width="11" height="7"/>'),
 ('rounded-16', 'Rounded rectangle (small)', 16, 'menu, right-click menu', 'ink', '<rect x="2.5" y="4.5" width="11" height="7" rx="3"/>'),
 ('triangle-16', 'Triangle (small)', 16, 'menu, right-click menu', 'ink', '<path d="M8 2.5L14 13.5H2Z"/>'),
 ('right-triangle-16', 'Right-angled triangle (small)', 16, 'menu, right-click menu', 'ink', '<path d="M2.5 2.5V13.5H13.5Z"/>'),
 ('diamond-16', 'Diamond (small)', 16, 'menu, right-click menu', 'ink', '<path d="M8 1.5L14.5 8L8 14.5L1.5 8Z"/>'),
 ('pentagon-16', 'Pentagon (small)', 16, 'menu, right-click menu', 'ink', '<path d="M8 1.5L14.5 6.5L12 13.5H4L1.5 6.5Z"/>'),
 ('hexagon-16', 'Hexagon (small)', 16, 'menu, right-click menu', 'ink', '<path d="M5 2.5H11L14.5 8L11 13.5H5L1.5 8Z"/>'),
 ('octagon-16', 'Octagon (small)', 16, 'menu, right-click menu', 'ink', '<path d="M5.5 1.5H10.5L14.5 5.5V10.5L10.5 14.5H5.5L1.5 10.5V5.5Z"/>'),
 ('belt-16', 'Conveyor: belt', 16, 'Conveyor menu', 'ink', '<rect x="1.5" y="5.5" width="13" height="5"/><path d="M4.5 4.5V11.5M11.5 4.5V11.5"/>'),
 ('screw-16', 'Conveyor: screw', 16, 'Conveyor menu', 'ink',
  '<rect x="6.5" y="5.5" width="8" height="5"/><path d="M7.5 10.5L9 5.5M9.5 10.5L11 5.5M11.5 10.5L13 5.5"/><rect x="5" y="7" width="1.5" height="2" %s/><circle cx="3" cy="8" r="2.25"/>' % FI),
 ('conveyor-plan', 'Conveyor: plan view', 16, 'Conveyor menu', 'ink', '<rect x="1.5" y="4.5" width="13" height="7"/><path d="M4.5 3.5V12.5M11.5 3.5V12.5"/>'),
 ('conveyor-side', 'Conveyor: side view', 16, 'Conveyor menu', 'ink',
  '<path d="M5 5.5H11A2.5 2.5 0 0 1 11 10.5H5A2.5 2.5 0 0 1 5 5.5Z"/><circle cx="5" cy="8" r="1" %s/><circle cx="11" cy="8" r="1" %s/>' % (FI, FI)),
 ('arrows-off', 'Conveyor arrows: off', 16, 'Conveyor menu', 'ink', '<path stroke-dasharray="1 2" d="M1.5 8H14.5"/>'),
 ('arrows-one-way', 'Conveyor arrows: one way', 16, 'Conveyor menu', 'ink', DOTS + '<path d="M6.5 4.5L10 8L6.5 11.5Z" %s/>' % FI),
 ('arrows-reverse', 'Conveyor arrows: reverse', 16, 'Conveyor menu', 'ink', DOTS + '<path d="M9.5 4.5L6 8L9.5 11.5Z" %s/>' % FI),
 ('arrows-both', 'Conveyor arrows: both ways', 16, 'Conveyor menu', 'ink', '<path d="M6 4.5L2.5 8L6 11.5Z" %s/><path d="M10 4.5L13.5 8L10 11.5Z" %s/><path d="M6 8H10"/>' % (FI, FI)),
])

G7 = ('More tools of the left toolbar, construction, Array, the rest', [
 ('callout-on-line', 'Callout on a line', 20, 'left toolbar, Callout menu', 'ink',
  '<path d="M4.5 15.5L8.5 11.5H18"/><path %s d="M12.5 5.5L13.5 4.5V8.5"/><rect x="2" y="15" width="3" height="3" %s/>' % (R, FI)),
 ('callout-note', 'Note', 20, 'left toolbar, Callout menu', 'ink', '<path d="M18 12.5H8.5L3.5 17.5"/><path d="M3.5 13.5V17.5H7.5"/><path d="M10 6.5H18M10 9.5H15"/>'),
 ('height-section', 'Height mark: section', 20, 'left toolbar, Callout menu', 'ink, cover',
  '<path d="M2 16.5H18"/><path d="M15 2.5V7.5M12.5 5H17.5"/><path %s d="M3.5 8.5H11.5L7.5 16.5Z" %s/>' % (RJ, C)),
 ('height-top-view', 'Height mark: top view', 20, 'left toolbar, Callout menu', 'ink',
  '<path d="M7 10V4.5A5.5 5.5 0 0 1 12.5 10ZM7 10V15.5A5.5 5.5 0 0 1 1.5 10Z" %s/><circle cx="7" cy="10" r="5.5"/><path d="M15.5 7.5V12.5M13 10H18"/>' % FI),
 ('construction-line-16', 'Construction line (small)', 16, 'Construction menu', 'red, ink',
  '<path stroke="%s" d="M1.5 13.5L13.5 4.5"/><circle cx="6" cy="10.125" r="1.75" %s/>' % (RED, FI)),
 ('construction-cross', 'Construction cross', 16, 'Construction menu', 'red, ink',
  '<path stroke="%s" d="M1.5 8H14.5M8 1.5V14.5"/><circle cx="8" cy="8" r="1.75" %s/>' % (RED, FI)),
 ('snap-point-16', 'Snap point (small)', 16, 'Construction menu', 'ink, pink',
  '<path d="M1.5 5.5H5.5M10.5 10.5V14.5"/><circle stroke="%s" cx="10.5" cy="5.5" r="3"/><path stroke="%s" d="M10.5 1.5V9.5M6.5 5.5H14.5"/>' % (PINK, PINK)),
 ('oval', 'Oval', 20, 'left toolbar', 'ink', '<ellipse cx="10" cy="10" rx="7.5" ry="5.5"/>'),
 ('rounded-rectangle', 'Rounded rectangle', 20, 'left toolbar', 'ink', '<rect x="3.5" y="5.5" width="13" height="9" rx="3.5"/>'),
 ('right-triangle', 'Right-angled triangle', 20, 'left toolbar', 'ink', '<path d="M3.5 3.5V16.5H16.5Z"/>'),
 ('diamond', 'Diamond', 20, 'left toolbar', 'ink', '<path d="M10 2.5L17.5 10L10 17.5L2.5 10Z"/>'),
 ('pentagon', 'Pentagon', 20, 'left toolbar', 'ink', '<path d="M10 2.5L17.5 8L14.5 16.5H5.5L2.5 8Z"/>'),
 ('hexagon', 'Hexagon', 20, 'left toolbar', 'ink', '<path d="M6.5 3.5H13.5L17.5 10L13.5 16.5H6.5L2.5 10Z"/>'),
 ('octagon', 'Octagon', 20, 'left toolbar', 'ink', '<path d="M6.5 2.5H13.5L17.5 6.5V13.5L13.5 17.5H6.5L2.5 13.5V6.5Z"/>'),
 ('go-right', 'Direction: right', 16, 'Array panel', 'ink', '<path d="M2.5 8H13.5"/><path d="M10 4.5L13.5 8L10 11.5"/>'),
 ('go-up', 'Direction: up', 16, 'Array panel', 'ink', '<path d="M8 13.5V2.5"/><path d="M4.5 6L8 2.5L11.5 6"/>'),
 ('turn-ccw', 'Counter-clockwise', 16, 'Array panel', 'ink',
  '<path d="M14 10A5 5 0 0 0 4 10"/><path d="M7 10H1L4 13Z" %s/><rect x="8" y="9" width="2" height="2" %s/>' % (FI, FI)),
 ('go-left', 'Direction: left', 16, 'Array panel', 'ink', '<path d="M13.5 8H2.5"/><path d="M6 4.5L2.5 8L6 11.5"/>'),
 ('go-down', 'Direction: down', 16, 'Array panel', 'ink', '<path d="M8 2.5V13.5"/><path d="M4.5 10L8 13.5L11.5 10"/>'),
 ('turn-cw', 'Clockwise', 16, 'Array panel', 'ink',
  '<path d="M2 10A5 5 0 0 1 12 10"/><path d="M9 10H15L12 13Z" %s/><rect x="6" y="9" width="2" height="2" %s/>' % (FI, FI)),
 ('colour-picker', 'Pick a colour', 16, 'colour window', 'ink', eyedropper()),
 ('submenu-arrow', 'Open a submenu', 14, 'right-click menu', 'ink', '<path d="M5.5 3.5L9 7L5.5 10.5"/>'),
])

NOTE = 'ink: the button colour. grey: the soft grey fill. cover: filled with the background behind the icon, hiding what lies under it. shade: ink at 45 %. soft shade: the same, blurred. red, pink: the app\'s colours. live: the colour the user has chosen (shown here in blue).'
COLS, CW, CH, K = 6, 290, 330, 8
n0 = 45
for gi, (title, icons) in enumerate((G3, G4, G5, G6, G7)):
    num = gi + 3
    rows = (len(icons) + COLS - 1) // COLS
    W, H = COLS * CW, rows * CH + 110
    o = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" font-family="Segoe UI, Arial, sans-serif">' % (W, H, W, H),
         '<!-- Sheet %d: %s. %d icons as plain vector shapes. Each icon is its own nested <svg> with its own box (viewBox 0 0 N N, in CSS pixels), shown here 8 times enlarged. The shapes are ideal outlines: not fitted to any pixel grid. data-roles names the colours of its parts. -->' % (num, title, len(icons)),
         '<rect width="%d" height="%d" fill="#ffffff"/>' % (W, H)]
    for i, (iid, name, size, where, roles, body) in enumerate(icons):
        x, y = (i % COLS) * CW, (i // COLS) * CH
        px = size * K
        o.append('<svg id="%s" data-roles="%s" overflow="visible" x="%d" y="%d" width="%d" height="%d" viewBox="0 0 %d %d" %s>%s</svg>' % (iid, roles, x + (CW - px) // 2, y + 30 + (160 - px) // 2, px, px, size, size, S, body))
        o.append('<text x="%d" y="%d" font-size="19" text-anchor="middle" fill="#000000">%d. %s</text>' % (x + CW // 2, y + 232, n0 + i, name))
        o.append('<text x="%d" y="%d" font-size="15" text-anchor="middle" fill="#6e6e6e">%d x %d px, %s</text>' % (x + CW // 2, y + 256, size, size, where))
        o.append('<text x="%d" y="%d" font-size="15" text-anchor="middle" fill="#6e6e6e">%s</text>' % (x + CW // 2, y + 278, roles))
    n0 += len(icons)
    o.append('<text x="20" y="%d" font-size="16" fill="#6e6e6e">Sheet %d: %s. Each icon is a plain vector shape in its own box, shown 8 times enlarged. Under each: its size, where the app shows it, the colours of its parts.</text>' % (rows * CH + 40, num, title))
    o.append('<text x="20" y="%d" font-size="14" fill="#6e6e6e">%s</text>' % (rows * CH + 66, NOTE))
    o.append('</svg>')
    io.open(os.path.join(OUT, 'icons-reference-%d.svg' % num), 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
    print(num, len(icons), W, H, title)
print('icons:', n0 - 45)
