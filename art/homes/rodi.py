"""Rodi's signal house: a steep folded roof, and a tower whose tuning fork holds the north star."""
from building import *

h = Home().ground(); W, EAVE, TOP, DEEP = 1.45, 2.26, 3.74, 2.90; BACK = FRONT - DEEP
place = h.gable(W, EAVE, TOP, DEEP, 'ivory')
for side in (-1, 1):
    spots = [(side * x, y) for x, y in [(-1.30, .62), (-.86, .80), (-.42, .86), (.04, 1.02), (.30, .66), (.86, .84), (.62, 1.22)]]
    h.stitch(lambda x, y, z, s=side: place(s, x, y, z), spots, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 3)])      # the Little Dipper
skirting = [(-1.34, .36), (1.34, .36), (1.34, .90), (-1.34, .90)]
h.add(sheet(skirting, .06, 'slate', fold=.012).at(T(0, 0, FRONT + .02)))
for side in (-1, 1):
    h.add(sheet(skirting, .06, 'slate', fold=.012).at(T(side * (W + .02), 0, .07) @ R('y', side * 90)))
    for z in (FRONT - .02, BACK + .02): h.add(box(.17, 1.90, .17, 'wood', fold=.018).at(T(side * W, 1.30, z)))
h.add(sheet([(-W - .06, EAVE - .10), (W + .06, EAVE - .10), (W + .06, EAVE + .06), (-W - .06, EAVE + .06)], .10, 'wood', fold=.012).at(T(0, 0, FRONT + .03)))
for x in (-.96, .96): h.window(T(x, 1.18, FRONT), .46, .74, shutter='navySoft', sill='wood')
h.window(T(-W, 1.25, .10) @ R('y', -90), .74, .74, sill='wood'); h.window(T(-.30, 1.25, BACK) @ R('y', 180), .74, .74, shutter='navySoft')
h.round_window(T(0, 2.90, FRONT), .27)
h.door(T(0, .22, FRONT), 1.0, 1.98, 'navy', badge=(star(8, .20, .075), 'gold'), leaf_edge='navySoft').steps().canopy(2.12, .80, 'navySoft', 'card')

C = (1.02, -.62)                                                     # the signal tower
def t(y, r, sides=8, turn=22.5, pleat=0): return ring(y, r, None, sides, turn, C[0], C[1], pleat)
h.add(loft([t(.30, .80), t(.56, .76)], 'stone', fold=.018), loft([t(.56, .72), t(1.9, .70), t(3.40, .67)], 'ivory', fold=.018, wear=.5))
for y in (2.30, 3.06): h.add(loft([t(y, .76), t(y + .12, .76)], 'gold', fold=.01))
h.add(loft([t(3.36, .72), t(3.48, .92), t(3.56, .92)], 'navySoft', fold=.014))
for i in range(8):
    p, q = t(3.56, .86)[i], t(3.84, .49)[i]; h.add(box(.055, .30, .055, 'gold', fold=0).at(T(p[0], 3.71, p[2])), box(.06, .64, .06, 'card', fold=0).at(T(q[0], 3.88, q[2])))
h.add(loft([t(3.84, .90), t(3.90, .90), t(3.90, .82), t(3.84, .82)], 'gold', caps=(False, False), fold=0))
h.glass.append(loft([t(3.57, .47), t(4.18, .47)], 'glass', fold=0, ink=False))
h.add(loft([t(4.10, .96, 16, 0, .10), t(4.26, .74, 16, 0, .10), t(4.66, .30, 16, 0, .08), t(4.90, .07, 16, 0)], 'navy', fold=.010, wear=.25))
h.snow.append(loft([t(4.34, .70, 16, 0, .06), t(4.72, .30, 16, 0, .05), t(5.00, .06, 16, 0)], 'card', fold=.008))
h.add(loft([t(4.86, .10, 6, 0), t(4.94, .13, 6, 0), t(5.04, .06, 6, 0)], 'gold', fold=0))
fork = [(-.30, 1.02), (-.18, 1.02), (-.18, .46), (-.12, .36), (.12, .36), (.18, .46), (.18, 1.02), (.30, 1.02), (.30, .42), (.17, .24), (.055, .20), (.055, 0), (-.055, 0), (-.055, .20), (-.17, .24), (-.30, .42)]
mast = T(C[0], 4.98, C[1]) @ S(.80)
h.add(sheet(fork, .11, 'silver', edge=0xb9c2cf, fold=.010).at(mast), sheet([(-.33, .60), (-.15, .66), (-.15, .74), (-.33, .68)], .14, 'gold', edge='goldPale', ink=False).at(mast), sheet([(.15, .50), (.33, .56), (.33, .64), (.15, .58)], .14, 'gold', edge='goldPale', ink=False).at(mast))
for turn in (0, 90): h.sign.append(sheet(star(4, .24, .065), .05, 'starlight', edge='starlight', ink=False).at(mast @ T(0, .86, 0) @ R('y', turn)))
h.window(Matrix.Translation((C[0] + .66 * math.sin(math.radians(68)), 2.54, C[1] + .66 * math.cos(math.radians(68)))) @ R('y', 68), .26, .40)
h.finish('home-rodi', tuple((mast @ T(0, .86, 0)).translation))
