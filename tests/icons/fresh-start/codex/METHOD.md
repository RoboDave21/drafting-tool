# Drafting Icons: the method

**Draw for the screen’s actual pixels, once.** A small drawing recipe makes each icon at the screen’s density. A 20 CSS px icon becomes 20, 25 or 30 screen pixels. The page redraws when it moves between screens. It places the finished bitmap on whole screen pixels, without stretching it.

**Use one fine pen.** Outlines are one physical pixel wide at all three densities. Straight walls sit on pixel centres. Circles stay circular: fit their centre and radius together, rather than rounding four separate sides. Hollow details stay transparent, including over the active blue background. The supplied red and green accents are retained.

**Smooth the edge without blurring it.** Draw at 16 times the resolution, then average every 16 × 16 block once. That gives the coverage of each screen pixel. There are no blur, shadow, sharpening or contrast filters. Curves need partially covered edge pixels to look smooth. Removing every grey edge pixel would make them jagged. At these sizes a circle cannot have exactly the same darkest pixel everywhere as an aligned straight line; this method preserves geometric thickness and smoothness.

**Centre the finished ink.** Move it only by whole pixels. An odd number of ink pixels inside an even button sometimes requires a half-pixel difference between the margins. At 125%, an 18 CSS px icon would occupy 22.5 physical pixels: use a 23-pixel bitmap, displayed at 18.4 CSS px inside its nominal slot, rather than resampling it. The other supplied size/density combinations are integral.

To draw another icon:

1. Choose its 20, 18 or 16 px box. Sketch a clear outline at that size; leave space around it. Compare its proportions with Rectangle, Circle and Line.
2. Fit straight edges to the screen’s pixel centres. Keep curves smooth and details open. Use one shared centre for a ring, cross or concentric bend. Avoid tiny notches that will close at real size.
3. Ask the developer to add that drawing to the supplied drawing object. Each entry is independent. The script provides straight lines, paths, rectangles, rings and dots; the same renderer handles every icon.
4. Open the comparison page at 100%, 150% and 125%, in that order. Inspect true size first, then the enlarged **finished pixels** on white, dark and both blue backgrounds. Compare every new icon beside the same weight samples. Fix the geometry before adding detail.

**Choice to judge:** the pen remains a fine physical hairline on denser screens. It does not grow to 1.5 pixels. The result is finer at 150% in CSS terms.

**Validation limit:** Edge and Chrome did not start in the automated test environment; the available preview blocks `file://`. No browser pixel inspection was completed. The delivered page states this explicitly. Treat this as a candidate set until that inspection is done.
