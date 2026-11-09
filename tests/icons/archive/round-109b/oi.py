p = 'C:/Users/David Grbic/Coding/Programs/drafting-tool/docs/open-items.md'
s = open(p, encoding='utf-8').read()
a = s.index('0. **The icon round**'); b = s.index('1. **Plan A step 2')
new = r"""0. **The icon round** (his plan): rounds 109a to 109d done, the comparison page `tests/icons/compare.html` and the
   findings ([history/round-109a-icons.md](history/round-109a-icons.md), "109b" to "109d", with the second AI's report).
   His picks so far: B overall, group A, grid B, dashed B; E (pixel art) rejected; F "looks better"; his rule: one weight
   for every line of an icon, like Figma. **Waiting for** his picks at work (100 %) and at home (150 %): G1 / G2 / G3 or F
   (all or per icon), circle and oval radius, cloud, opacity P1 / P2 (or O1 / O2). Round 109 then applies it to every
   icon and updates the icon rules ([design/icons.md](design/icons.md)) and the pixel test (curves judged by even weight,
   not by full pixels).
"""
s = s[:a] + new + s[b:]
open(p, 'w', encoding='utf-8', newline='\n').write(s)
