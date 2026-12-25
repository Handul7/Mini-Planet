"""Argos's watch: a lighthouse in a violet hood. The lens is a peacock's eye, a bronze owl keeps the rail."""
from building import *

h = Home(); t = lambda y, r, n=10, turn=18, z=0, pleat=0: ring(y, r, None, n, turn, 0, z, pleat)
h.add(loft([t(.06, 1.26), t(.26, 1.24), t(.34, 1.14)], 'stoneDeep', fold=.016), loft([t(.34, 1.00), t(.72, .92)], 'violetDeep', fold=.014))
h.add(loft([t(.70, .86), t(1.80, .74), t(3.00, .66)], 'ivory', fold=.016, wear=.5))
def spiral(turns, y0, y1, w, color):                                   # a robe hem wound round the tower
    m = 34; rad = lambda y: .885 - (y - .70) / 2.30 * .215; pts = []
    for i in range(m + 1): a = i / m * turns * math.tau - .7; y = y0 + (y1 - y0) * i / m; pts.append((a, y))
    rows = [[(math.sin(a) * (rad(y + s * w) + .012), y + s * w, math.cos(a) * (rad(y + s * w) + .012)) for a, y in pts] for s in (0, 1)]
    h.add(loft(rows, color, closed=False, fold=0, ink=False, tint=lambda l, i, b: linear(color) * (1.05 if i % 2 else .96)))
spiral(1.05, .74, 2.35, .44, 'violet'); spiral(1.05, 1.18, 2.79, .045, 'gold')
for y, r, c in ((.70, .93, 'gold'), (2.96, .74, 'gold')): h.add(loft([t(y, r), t(y + .10, r)], c, fold=.008))
h.add(loft([t(3.02, .74), t(3.16, 1.00), t(3.24, 1.02), t(3.30, .98)], 'violet', fold=.012))
for i in range(10):
    p = t(3.28, .93)[i]; h.add(box(.045, .34, .045, 'gold', fold=0).at(T(p[0], 3.46, p[2])))
h.add(loft([t(3.60, .96), t(3.67, .96), t(3.67, .88), t(3.60, .88)], 'gold', caps=(False, False), fold=0))
h.glass.append(loft([t(3.30, .56), t(4.22, .56)], 'glass', fold=0, ink=False)); [h.add(box(.055, .94, .055, 'violetDeep', fold=0).at(T(p[0], 3.76, p[2]))) for p in t(0, .585)]
def hood(y, r, z=0, flare=0): return [(math.sin(a) * r, y + flare * max(0, math.cos(a)) ** 3, math.cos(a) * r + z) for a in (i / 16 * math.tau for i in range(16))]
cloth = lambda l, i, b: linear(['violet', 'violetSoft'][i % 2]) * (.94 + l * .03)
HOOD = [hood(4.04, 1.02, 0, .10), hood(4.12, 1.00, 0, .10), hood(4.52, .82, -.02, .05), hood(4.98, .54, -.07), hood(5.38, .27, -.17), hood(5.62, .02, -.34)]
h.add(loft(HOOD, 'violet', fold=.012, tint=cloth)); [h.add(bar(a, b, .09, .10, 'gold', up=(0, 1, 0), ink=True)) for a, b in zip(HOOD[0], HOOD[0][1:] + HOOD[0][:1])]
h.snow.append(loft([hood(4.60, .81, -.02, .04), hood(5.05, .54, -.07), hood(5.45, .27, -.17), hood(5.70, .02, -.34)], 'card', fold=.008))
tip = Vector((0, 5.60, -.33)); h.add(bar(tip, tip + Vector((0, -.16, -.08)), .02, .02, 'gold'), sheet(star(4, .15, .042), .035, 'goldPale', edge='gold').at(Matrix.Translation(tip + Vector((0, -.28, -.09)))))
def peacock(m, s, out=h.paper, light=True):
    for k, c in ((1.0, 'gold'), (.84, 'teal'), (.62, 'tealSoft'), (.42, 'violetDeep')): out.append(flat(round_shape(s * .78 * k, s * k, 12), .02 + (1 - k) * .10, c, m @ T(0, -(1 - k) * s * .22, 0), depth=.04))
    if light: h.glow.append(flat(round_shape(s * .20, s * .26, 8), .105, 'starlight', m @ T(0, -s * .14, 0), depth=.03))
def on_hood(angle, y, r, lean): a = math.radians(angle); return T(math.sin(a) * r, y, math.cos(a) * r - .03) @ R('y', angle) @ R('x', -lean)
peacock(on_hood(0, 4.56, .84, 38), .30)
for angle in (72, 144, 216, 288): peacock(on_hood(angle, 4.50, .84, 32), .20, light=False)
for angle, y, r, s in ((36, 4.86, .67, .10), (-36, 4.86, .67, .10), (108, 4.88, .62, .09), (-108, 4.88, .62, .09), (0, 5.14, .42, .08), (180, 4.92, .66, .10)): h.add(flat(star(4, s, s * .28), .03, 'goldPale', on_hood(angle, y, r, 42), depth=.02))
SIGN = T(0, 3.78, .60); h.add(hoop(.40, .31, .13, 'gold', 14).at(SIGN))   # the great lens under the hood
for k, c in ((.31, 'tealSoft'), (.22, 'crystalLight'), (.12, 'starlight')): h.sign.append(sheet(round_shape(k, k, 12), .05, c, edge=c, ink=False).at(SIGN @ T(0, 0, .05 + (.31 - k) * .5)))
h.add(sheet([(-.50, .30), (.50, .30), (.50, 2.00), (0, 2.46), (-.50, 2.00)], .50, 'ivory', edge='ivory', fold=.014).at(T(0, 0, .88)))        # the porch
for s in (-1, 1): h.add(sheet([(0, 2.62), (s * .66, 1.98), (s * .66, 1.86), (0, 2.48)], .66, 'violet', edge='gold', fold=.012).at(T(0, 0, .92)))
h.door(T(0, .20, 1.13), .74, 1.70, 'violetDeep', frame='gold', jamb='night', leaf_edge='violetSoft'); peacock(T(0, 2.19, 1.16), .12)
for i, tone in enumerate(('stoneDeep', 'stone')): h.add(box(1.16 - i * .18, .11 + (.34 if i == 0 else 0), .40, tone, fold=.012).at(T(0, .09 + i * .10 - (.17 if i == 0 else 0), 1.46 - i * .16)))
for angle, y in ((92, 1.52), (-92, 1.86), (180, 1.20), (180, 2.34), (64, 2.62)): a = math.radians(angle); r = .885 - (y - .50) / 2.30 * .215 + .005; h.window(T(math.sin(a) * r, y - .16, math.cos(a) * r) @ R('y', angle), .24, .36, frame='violetDeep', bars=(0, 1), arch=True)
O = T(.80, 3.66, .46) @ R('y', 46)                                    # the owl on the rail
feather = lambda level, i, b: linear(['bronze', 'bronzeLight'][(i + level) % 2])
h.add(loft([ring(0, .09, .08, 8), ring(.13, .17, .15, 8), ring(.31, .155, .14, 8), ring(.40, .145, .13, 8)], 'bronze', fold=.004, tint=feather).at(O), loft([ring(.38, .14, .13, 8), ring(.50, .175, .15, 8), ring(.61, .145, .125, 8), ring(.65, .05, .05, 8)], 'bronzeLight', fold=.004).at(O))
for s in (-1, 1):
    h.add(sheet([(s * .03, 0), (s * .13, 0), (s * .135, .11)], .04, 'bronzeDeep', ink=False).at(O @ T(0, .61, .02)), sheet([(s * .01, .03), (s * .10, .11), (s * .09, -.09), (s * .02, -.20)], .04, 'violetSoft', edge='gold', fold=.003).at(O @ T(s * .14, .25, -.01) @ R('y', s * 58)), flat(round_shape(.064, .064, 8), .145, 'gold', O @ T(s * .066, .52, 0)))
    h.glow.append(flat(round_shape(.038, .038, 8), .165, 'starlight', O @ T(s * .066, .52, 0)))
h.add(loft([ring(-.04, .008, sides=4), ring(.03, .028, sides=4)], 'goldPale', fold=0, ink=False).at(O @ T(0, .46, .165)))
h.finish('home-argos', tuple(SIGN.translation), longest=.8)
