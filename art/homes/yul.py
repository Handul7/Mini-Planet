"""Yul's mending hall: deep teal eaves that lift at the corners, golden seams in the walls, a crystal that hums."""
from building import *

h = Home().ground(3.62, 3.26, 'stoneDeep'); W, D, TOPW, UP = 1.42, 1.36, 2.26, .14; Z = FRONT - D
tone = lambda l, i, b: linear(['teal', 'tealSoft'][i % 2]) * (.92 + l * .05)
wall = lambda k, y: [(x * k, yy, z * k + Z) for x, yy, z in oblong(W, D, y, m=1)]
h.add(loft([wall(1, .34), wall(1, TOPW + .10)], 'ivory', fold=.022, wear=.5, tint=lambda l, i, b: b))
for x in (-1, 1):
    for z in (-1, 1): h.add(loft([ring(.34, .13, sides=6, cx=x * W, cz=Z + z * D), ring(TOPW + .12, .11, sides=6, cx=x * W, cz=Z + z * D)], 'leather', fold=.012), loft([ring(.30, .19, sides=6, cx=x * W, cz=Z + z * D), ring(.46, .16, sides=6, cx=x * W, cz=Z + z * D)], 'stone', fold=.01))
eave = lambda w, y, lift, push=0: [(x, yy + UP, z + Z) for x, yy, z in oblong(w, w * .95, y, lift, 6, push)]
LEVELS = [eave(2.06, 2.12, .44, .10), eave(1.98, 2.28, .42, .08), eave(1.46, 2.58, .20, .03), eave(.98, 3.00, .06), eave(.60, 3.48, 0)]
h.add(loft(LEVELS, 'teal', fold=.014, wear=.30, tint=tone))
for a, b in zip(LEVELS[0], LEVELS[0][1:] + LEVELS[0][:1]): h.add(bar(a, b, .10, .13, 'gold', up=(0, 1, 0), ink=True))
for c in range(4):                                                    # ridges and the little bells at their ends
    path = [Vector(l[c * 6]) + Vector((0, .05, 0)) for l in LEVELS[1:]]
    for a, b in zip(path, path[1:]): h.add(bar(a, b, .15, .12, 'tealDeep', up=(0, 1, 0), ink=True))
    tip = Vector(LEVELS[0][c * 6]); h.add(bar(tip + Vector((0, -.02, 0)), tip + Vector((0, -.16, 0)), .02, .02, 'gold'), loft([ring(-.34, .085, sides=6), ring(-.22, .062, sides=6), ring(-.15, .02, sides=6)], 'gold', fold=0).at(Matrix.Translation(tip)), loft([ring(-.40, .010, sides=4), ring(-.33, .022, sides=4)], 'coral', fold=0, ink=False).at(Matrix.Translation(tip)))
h.snow.append(loft([[(x * .96, y + .09, (z - Z) * .96 + Z) for x, y, z in LEVELS[2]], [(x, y + .10, z) for x, y, z in LEVELS[3]], [(x, y + .09, z) for x, y, z in LEVELS[4]]], 'card', fold=.01))
up = lambda w, y, lift=0, push=0: [(x, yy + UP, z + Z) for x, yy, z in oblong(w, w * .95, y, lift, 6, push)]    # the upper drum and its own small roof
h.add(loft([up(.56, 3.42), up(.56, 3.86)], 'ivory', fold=.012, tint=lambda l, i, b: b)); [h.glass.append(sheet([(-.34, 0), (.34, 0), (.34, .24), (-.34, .24)], .04, 'glass', edge='glass', ink=False).at(T(0, 3.55 + UP, Z) @ R('y', t) @ T(0, 0, .56 if t % 180 == 0 else .585))) for t in (0, 90, 180, 270)]
SMALL = [up(.98, 3.80, .24, .10), up(.92, 3.90, .22, .08), up(.56, 4.10, .08), up(.20, 4.46)]
h.add(loft(SMALL, 'teal', fold=.012, tint=tone)); h.snow.append(loft([[(x, y + .07, z) for x, y, z in l] for l in SMALL[2:]], 'card', fold=.006))
for a, b in zip(SMALL[0], SMALL[0][1:] + SMALL[0][:1]): h.add(bar(a, b, .07, .09, 'gold', up=(0, 1, 0), ink=True))
h.add(loft([ring(4.42 + UP, .24, sides=8, cz=Z), ring(4.52 + UP, .28, sides=8, cz=Z), ring(4.60 + UP, .18, sides=8, cz=Z)], 'gold', fold=.006))
h.glow += [crystal(T(0, 4.52 + UP, Z), .92, .155), crystal(T(.06, 4.52 + UP, Z) @ R('z', -24), .56, .10), crystal(T(-.05, 4.52 + UP, Z + .03) @ R('z', 26) @ R('x', 10), .48, .09)]
SIGN = (0, 5.04 + UP, Z); h.sign += [hoop(.50, .43, .05, 'crystalLight', 18, ink=False, fold=0).at(T(*SIGN) @ T(0, 0, -.025)), hoop(.70, .655, .04, 'crystal', 20, ink=False, fold=0).at(T(*SIGN) @ T(0, 0, -.02))]
for x in (-.93, .93):                                                 # moon windows with a lattice
    h.round_window(T(x, 1.42, FRONT), .29, frame='leather', cross=None, )
    for d in (-.10, .10): h.add(box(.026, .52, .04, 'leather', fold=0, ink=False).at(T(x + d, 1.42, FRONT + .08)), box(.52, .026, .04, 'leather', fold=0, ink=False).at(T(x, 1.42 + d, FRONT + .08)))
    h.add(box(.72, .16, .18, 'leather', fold=.01).at(T(x, .86, FRONT + .10)))
    for i in range(3): h.glow.append(crystal(T(x + (i - 1) * .20, .92, FRONT + .11) @ R('z', (1 - i) * 12), .24 - abs(i - 1) * .06, .050))
for side in (-1, 1): h.window(T(side * W, 1.05, Z) @ R('y', side * 90), .86, .80, frame='leather', bars=(3, 1))
h.window(T(0, 1.05, Z - D) @ R('y', 180), 1.0, .80, frame='leather', bars=(3, 1))
def seam(points, m):                                                  # broken once, joined with gold
    for a, b in zip(points, points[1:]): h.add(bar(m @ Vector((*a, .012)), m @ Vector((*b, .012)), .030, .022, 'gold', up=m.to_3x3() @ Vector((0, 0, 1))))
seam([(-1.36, 1.92), (-1.12, 1.84), (-.98, 1.95), (-.72, 1.80), (-.60, 1.94)], T(0, 0, FRONT)); seam([(1.38, .50), (1.16, .62), (1.02, .52), (.72, .66), (.60, .56)], T(0, 0, FRONT)); seam([(-1.05, .62), (-.70, .80), (-.52, 1.30), (-.80, 1.70), (-.62, 2.0)], T(W, 0, Z) @ R('y', 90)); seam([(-.52, 1.30), (-.18, 1.16)], T(W, 0, Z) @ R('y', 90)); seam([(1.05, .62), (.70, .80), (.60, 1.40), (.84, 1.96)], T(-W, 0, Z) @ R('y', -90))
h.door(T(0, .22, FRONT), 1.0, 1.92, 'tealDeep', frame='leather', jamb='leatherDeep', leaf_edge='tealSoft')
seam([(-.38, .50), (-.20, .80), (-.30, 1.10), (-.08, 1.32)], T(0, .22, FRONT + .15)); seam([(.10, .40), (.26, .76), (.16, 1.04), (.36, 1.20)], T(0, .22, FRONT + .15)); h.steps(tones=('stoneDeep', 'stone'))
h.finish('home-yul', SIGN)
