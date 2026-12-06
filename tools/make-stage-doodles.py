"""Stage background tile: kids' doodles plus the TógBlocks logo + wordmark, all white
and faint so the 3D letters stay the star. Seamless: anything crossing an edge is
drawn again on the opposite side."""
import random, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OLD, FONT, OUT = sys.argv[1:4]
T = 600
random.seed(11)

# Doodle library, lifted from the current tile
old = open(OLD).read()
icons = list(dict.fromkeys(b for *_, b in re.findall(
    r'<g transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\) scale\(([-\d.]+)\)">(.*?)</g>', old)))
STUD_MARK = [b for b in icons if b.startswith('<rect x="-15" y="-15"')][0]
icons = [b for b in icons if b != STUD_MARK]  # the real logo replaces the outline stud mark

# Wordmark "TógBlocks" in Baloo 2 ExtraBold, as one path
f = TTFont(FONT)
gs, cmap = f.getGlyphSet(), f.getBestCmap()
upm = f['head'].unitsPerEm
pen = SVGPathPen(gs)
x = 0
for ch in 'TógBlocks':
    g = cmap[ord(ch)]
    gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
    x += gs[g].width
WORD_W = x / upm
word_d = pen.getCommands()

FS = 30                      # wordmark font size (px)
MARK = 34                    # logo square (px)
GAP = 8
lock_w = MARK + GAP + WORD_W * FS
def lockup():
    s = FS / upm
    hole = lambda cx, cy, r: f'M{cx - r} {cy}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z'
    m, r, h = MARK, MARK * 0.27, MARK * 0.155
    sq = f'M{r} 0H{m - r}A{r} {r} 0 0 1 {m} {r}V{m - r}A{r} {r} 0 0 1 {m - r} {m}H{r}A{r} {r} 0 0 1 0 {m - r}V{r}A{r} {r} 0 0 1 {r} 0Z'
    holes = ''.join(hole(m * a, m * b, h) for a in (0.33, 0.67) for b in (0.33, 0.67))
    return (f'<g transform="translate({-lock_w / 2:.1f} {-MARK / 2:.1f})">'
            f'<path fill-rule="evenodd" d="{sq}{holes}"/>'
            f'<path transform="translate({MARK + GAP} {MARK * 0.80:.1f}) scale({s:.5f})" d="{word_d}"/></g>')

items = []  # (svg, x, y, half-width, half-height)
LOCKS = [(150, 95, -6), (455, 300, 5), (175, 500, -4)]
for lx, ly, rot in LOCKS:
    items.append((f'<use href="#L" class="b" transform="translate({{x}} {{y}}) rotate({rot})"/>', lx, ly, lock_w / 2 + 6, MARK / 2 + 10))

# Doodles on a jittered grid, skipping cells under a lockup (with wrap-around)
N = 6
cell = T / N
def clear(x, y):
    for _, lx, ly, hw, hh in items[:len(LOCKS)]:
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if abs(x - (lx + dx)) < hw + 22 and abs(y - (ly + dy)) < hh + 22:
                    return False
    return True
pool = []
for j in range(N):
    for i in range(N):
        x = (i + 0.5) * cell + random.uniform(-cell * 0.22, cell * 0.22)
        y = (j + 0.5) * cell + random.uniform(-cell * 0.22, cell * 0.22)
        if not clear(x, y):
            continue
        if not pool:
            pool = icons[:]; random.shuffle(pool)
        body = pool.pop()
        rot, sc = random.uniform(-24, 24), random.uniform(0.8, 1.0)
        items.append((f'<g class="d" transform="translate({{x}} {{y}}) rotate({rot:.0f}) scale({sc:.2f})">{body}</g>', x, y, 22, 22))

out = []
for svg, x, y, hw, hh in items:
    for dx in (-T, 0, T):
        for dy in (-T, 0, T):
            X, Y = x + dx, y + dy
            if X + hw < 0 or X - hw > T or Y + hw < 0 or Y - hw > T:
                continue
            out.append(svg.replace('{x}', f'{X:.1f}').replace('{y}', f'{Y:.1f}'))

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{T}" height="{T}" viewBox="0 0 {T} {T}">'
       '<style>.d{fill:none;stroke:#fff;stroke-opacity:.2;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}'
       '.b{fill:#fff;fill-opacity:.17}</style>'
       f'<defs><g id="L">{lockup()}</g></defs>' + ''.join(out) + '</svg>')
open(OUT, 'w').write(svg)
print('items', len(items), 'drawn', len(out), 'bytes', len(svg), 'lockup width', round(lock_w))
