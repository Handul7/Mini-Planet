"""Anne's forest atelier: a round cottage under a straw hat, with a coral ribbon, wild roses and a brush for a chimney."""
from building import *

h = Home(); Z = -.02; n = 14
h.add(loft([ring(.10, 1.76, 1.64, n, cz=Z), ring(.30, 1.74, 1.62, n, cz=Z), ring(.36, 1.66, 1.54, n, cz=Z)], 'stone', fold=.02))
h.add(loft([ring(.34, 1.50, 1.44, n, cz=Z), ring(1.10, 1.46, 1.40, n, cz=Z), ring(2.50, 1.42, 1.36, n, cz=Z)], 'sageSoft', fold=.018, wear=.5))
for i in range(n): p, q = ring(.36, 1.52, 1.46, n, cz=Z)[i], ring(2.30, 1.44, 1.38, n, cz=Z)[i]; h.add(bar(p, q, .10, .08, 'wood', up=(p[0], 0, p[2] - Z), ink=True)) if i % 2 and i not in (1, n - 1) else None
h.add(loft([ring(.34, 1.56, 1.50, n, cz=Z), ring(.66, 1.53, 1.47, n, cz=Z)], 'sageDeep', caps=(False, True), fold=.012))
h.add(sheet([(-.74, .34), (.74, .34), (.74, 2.32), (0, 2.78), (-.74, 2.32)], .46, 'ivory', edge='sageSoft', fold=.018).at(T(0, 0, FRONT - .23)))        # a porch, so the door stands straight
hat = T(0, 0, Z) @ R('z', -3) @ T(0, .16, 0); N = 24
def weave(level, i, b): return linear(['straw', 'strawDeep'][(i + level) % 2]) * (1.02 + .03 * (level % 2))
def rim(r, y, w=0): return [(math.sin(a) * r, y + w * math.sin(a * 3 + .6), math.cos(a) * r * .96) for a in (i / N * math.tau for i in range(N))]
h.add(loft([rim(2.22, 2.10, .11), rim(2.18, 2.22, .11), rim(1.80, 2.40, .07), rim(1.36, 2.54, .02), rim(1.30, 3.00), rim(1.16, 3.42), rim(.78, 3.72), rim(.30, 3.84)], 'straw', fold=.012, wear=.45, tint=weave).at(hat))
h.snow += [loft([rim(1.16, 3.48), rim(.80, 3.79), rim(.30, 3.92)], 'card', fold=.01).at(hat), loft([rim(2.02, 2.38, .09), rim(1.78, 2.50, .07), rim(1.42, 2.62, .02)], 'card', caps=(False, True), fold=.01).at(hat)]
h.add(loft([rim(1.40, 2.54, .02), rim(1.37, 2.90)], 'coral', caps=(False, False), fold=.01).at(hat), loft([rim(1.42, 2.57, .02), rim(1.415, 2.62, .02)], 'card', caps=(False, False), fold=0, ink=False).at(hat), loft([rim(1.392, 2.82), rim(1.385, 2.87)], 'card', caps=(False, False), fold=0, ink=False).at(hat))
def around(angle, r, y): a = math.radians(angle); return hat @ T(math.sin(a) * r, y, math.cos(a) * r * .96) @ R('y', angle)
def rose(m, s, petal='card', tint_=0xffe3e4, heart='gold'):
    for a in range(5): d = Vector((math.sin(a * 1.2566), math.cos(a * 1.2566), 0)); h.add(ridge([Vector(), d * s * .55 + Vector((0, 0, s * .16)), d * s + Vector((0, 0, s * .06))], [s * .40, s * .86, 0], (0, 0, -s * 4), s * .14, petal, tint_).at(m))
    h.add(loft([ring(0, s * .24, sides=6), ring(s * .20, s * .14, sides=6)], heart, fold=0, ink=False).at(m @ R('x', 90)))
def leafy(m, s, turn, color='sageDeep'): d = Vector((math.sin(math.radians(turn)), math.cos(math.radians(turn)), 0)); h.add(ridge([d * s * .2, d * s * .8 + Vector((0, 0, s * .18)), d * s * 1.6], [s * .30, s * .62, 0], (0, 0, -s * 4), s * .14, color, 'leaf').at(m))
B = around(38, 1.42, 2.72)                                            # the bow and its roses
for t in (30, -40, 100, -110, 165): leafy(B @ T(0, 0, .02), .30, t)
rose(B @ T(0, 0, .10), .34); rose(B @ T(.36, -.10, .06) @ R('y', 14), .22, 'coral', 0xffb39d); rose(B @ T(-.33, .12, .05) @ R('y', -14), .24, 0xffd9a0, 'card')
for s, y in ((-1, -.42), (1, -.52)): h.add(sheet([(s * .02, 0), (s * .20, 0), (s * .34, y), (s * .22, y + .10), (s * .10, y - .03)], .035, 'coral', edge='card', fold=.006).at(B @ T(0, -.13, .12) @ R('x', -74)))
for angle in (150, 245, 300): m = around(angle, 1.42, 2.70); leafy(m, .22, 60); leafy(m, .22, -70); rose(m @ T(0, 0, .06), .20, ['card', 'coral', 0xffd9a0][angle % 3], 0xfff0ea)
for angle in (55, -55, 118, -118, 180):
    a = math.radians(angle); m = T(math.sin(a) * 1.45, 1.14, Z + math.cos(a) * 1.39) @ R('y', angle)
    h.window(m, .56, .66, frame='card', sill='wood', bars=(1, 1), arch=True)
h.door(T(0, .22, FRONT), .96, 1.90, 'sageDeep', frame='wood', jamb='leatherDeep', leaf_edge='sage', two=False).steps(1.56, ('stone', 'card'))
rose(T(0, 1.60, FRONT + .20), .15)
for x in (-1.02, 1.02):                              # flower pots and a paint pot
    p = T(x, .36, 1.22); h.add(loft([ring(0, .13, sides=8), ring(.24, .18, sides=8), ring(.28, .19, sides=8)], 0xc9764f if x < 0 else 'card', fold=.008).at(p))
    if x < 0: [leafy(p @ T(0, .26, 0) @ R('x', -30), .16, t) for t in (0, 70, -70, 140)]; rose(p @ T(0, .44, .08) @ R('x', -20), .14, 'coral', 0xffb39d)
    else:
        for i, (c, lean) in enumerate((('coral', 14), ('tealSoft', -10), ('gold', 2))): q = p @ T((i - 1) * -.06, .22, 0) @ R('z', lean); h.add(bar(q @ Vector((0, 0, 0)), q @ Vector((0, .36, 0)), .030, .030, 'wood', ink=True), loft([ring(.34, .030, sides=6), ring(.42, .046, sides=6), ring(.56, .002, sides=6)], c, fold=0).at(q))
C = hat @ T(-.62, 3.40, -.42) @ R('z', 9)                              # the chimney is a brush standing in the hat
h.add(loft([ring(0, .16, sides=8), ring(.62, .15, sides=8)], 'wood', fold=.010).at(C), loft([ring(.60, .18, sides=8), ring(.82, .20, sides=8)], 'gold', fold=.008).at(C), loft([ring(.80, .18, sides=8), ring(1.04, .27, sides=8), ring(1.30, .20, sides=8), ring(1.62, .01, sides=8)], 'ivory', fold=.006, tint=lambda l, i, b: linear(['ivory', 'crystalLight', 'tealSoft'][l]) * (1.04 if i % 2 else .96)).at(C))
SIGN = hat @ T(.10, 4.34, .05); h.add(bar((hat @ T(.10, 3.80, .05)).translation, SIGN.translation, .045, .045, 'wood', ink=True))
for i in range(6):                                                    # a paper pinwheel that turns with the wind
    a = math.radians(i * 60); d, e = Vector((math.sin(a), math.cos(a), 0)), Vector((math.cos(a), -math.sin(a), 0)); c, l = linear(['coral', 'goldPale', 'card'][i % 3]), linear(['blush', 'starlight', 'crystalLight'][i % 3])
    h.sign.append(Piece([SIGN @ (v + Vector((0, 0, .06))) for v in (Vector(), d * .40, d * .34 + e * .22 + Vector((0, 0, .02)), d * .14 + e * .10 + Vector((0, 0, .09)))], [[0, 1, 3], [1, 2, 3], [0, 2, 1], [0, 3, 2], [3, 1, 0], [3, 2, 1]], [c, l, c * .8, c * .9, c * .8, l * .8], ink=False))
h.sign.append(loft([ring(0, .055, sides=6), ring(.05, .035, sides=6)], 'gold', fold=0, ink=False).at(SIGN @ T(0, 0, .12) @ R('x', 90)))
h.finish('home-anne', tuple(SIGN.translation), sign_glows=False)
