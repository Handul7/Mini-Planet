"""Anne's farmhouse, after the novel: white boards, green gables, a porch to sit on, a brick chimney and the lit window of her attic room."""
from building import *

h = Home().ground(); WHITE, SHADOW = 0xfbf6ea, 0xe9e2d0; GREEN, MOSS, FRESH = 0x39785a, 0x4f916c, 0x9ccaa2
LONG, HALF, BACK, EAVE, TOP = 1.45, 1.04, -.50, 2.62, 3.78          # the long house, its ridge from side to side
WING, NEAR, WEAVE, WTOP = .80, 1.00, 2.84, 3.72                     # the gable that looks at the road
def roofed(m, *shape, **options):
    part = Home(); part.gable(*shape, WHITE, colors=(GREEN, MOSS), edge=FRESH, ridge_=GREEN, board=GREEN, **options)
    h.paper += [p.at(m) for p in part.paper]; h.snow += [p.at(m) for p in part.snow]
roofed(T(0, 0, BACK) @ R('y', 90) @ T(0, 0, LONG - FRONT), HALF, EAVE, TOP, LONG * 2, overhang=.26, teeth=9)
roofed(T(0, 0, NEAR - FRONT), WING, WEAVE, WTOP, 1.20, overhang=.24, teeth=5, courses=3)

def boards(m, w, low, high):                                        # overlapping white boards, one shadow line for each
    for i in range(int((high - low) / .30)): h.add(box(w, .030, .030, SHADOW, fold=0, ink=False).at(m @ T(0, low + (i + 1) * .30, .012)))
for s in (-1, 1):
    end = T(s * LONG, 0, BACK) @ R('y', s * 90); boards(end, HALF * 2 - .06, .36, EAVE)
    h.window(end @ T(0, 1.16, .02), .66, .78, shutter=GREEN, sill='wood').window(end @ T(0, 2.74, .02), .34, .36, arch=True, bars=(1, 1))
    h.window(T(s * 1.13, 1.20, BACK + HALF + .01), .32, .70, bars=(0, 1))
    h.window(T(s * .70, 1.20, BACK - HALF - .02) @ R('y', 180), .54, .72, shutter=GREEN)
    for z in (BACK + HALF, BACK - HALF): h.add(box(.13, EAVE - .30, .13, GREEN, fold=.012).at(T(s * LONG, .34 + (EAVE - .30) / 2, z)))
    h.add(box(.11, WEAVE - 2.44, .11, GREEN, fold=.010).at(T(s * WING, (WEAVE + 2.44) / 2, NEAR)))
boards(T(0, 0, BACK - HALF) @ R('y', 180), LONG * 2 - .1, .36, EAVE); boards(T(0, 0, NEAR), WING * 2 - .06, 2.50, WEAVE + .1)
h.window(T(0, 2.86, NEAR + .02), .44, .42, sill=GREEN, arch=True)     # the room under the gable: a lamp in it is a word to a friend

deck, edge, front = .44, 1.60, 1.50                                  # the porch
h.add(box(LONG * 2 + .14, .12, edge - .50, 'wood', fold=.012).at(T(0, deck - .06, (edge + .50) / 2)))
h.add(Piece([(x, y + t, z) for t in (0, .07) for x, y, z in ((-LONG - .14, 2.28, edge + .14), (LONG + .14, 2.28, edge + .14), (LONG + .14, 2.64, .52), (-LONG - .14, 2.64, .52))],
    [[4, 5, 6, 7], [3, 2, 1, 0], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], [linear(c) for c in (GREEN, WHITE, FRESH, FRESH, FRESH, FRESH)], .012))
h.snow.append(sheet([(-1.50, .22), (-1.1, .12), (-.6, .25), (-.1, .10), (.4, .24), (.9, .11), (1.50, .22), (1.50, 1.08), (-1.50, 1.08)], .08, 'card', fold=.01).at(T(0, 2.32, edge + .14) @ R('x', -72.5) @ T(0, 0, .09)))
h.add(box(LONG * 2 + .10, .13, .09, WHITE, fold=.008).at(T(0, 2.25, front)))
for s in (-1, 1):
    for x in (.66, 1.44): h.add(box(.10, 2.20 - deck, .10, WHITE, fold=.010).at(T(s * x, (2.20 + deck) / 2, front)))
    for y in (.56, .96): h.add(box(.72, .055, .06, WHITE, fold=0).at(T(s * 1.05, y, front)))
    for i in range(4): h.add(box(.040, .40, .035, WHITE, fold=0, ink=False).at(T(s * (.81 + i * .16), .76, front)))
h.door(T(0, deck - .04, NEAR), .92, 1.88, GREEN, frame='card', jamb='woodDeep', leaf_edge=FRESH, two=False).steps(1.24, ('stone', 'card'))

def rose(m, s, petal='coral', light=0xffb39d):
    for a in range(5): d = Vector((math.sin(a * 1.2566), math.cos(a * 1.2566), 0)); h.add(ridge([Vector(), d * s * .55 + Vector((0, 0, s * .16)), d * s + Vector((0, 0, s * .06))], [s * .40, s * .86, 0], (0, 0, -s * 4), s * .14, petal, light).at(m))
def leafy(m, s, turn): d = Vector((math.sin(math.radians(turn)), math.cos(math.radians(turn)), 0)); h.add(ridge([d * s * .2, d * s * .8 + Vector((0, 0, s * .18)), d * s * 1.6], [s * .30, s * .62, 0], (0, 0, -s * 4), s * .14, 'sageDeep', 'leaf').at(m))
for s in (-1, 1):                                                    # wild roses climb the outer posts
    for i, y in enumerate((.62, 1.02, 1.44, 1.84)):
        m = T(s * (1.44 + (.05 if i % 2 else -.05)), y, front + .08); leafy(m, .15, s * (50 + i * 30)); leafy(m, .15, s * -70)
        if i != 2: rose(m @ T(0, .05, .05), .12, *(('card', 0xffe3e4) if (i + s) % 2 else ('coral', 0xffb39d)))
hat = T(.76, 1.50, front + .075) @ R('z', -8) @ R('x', 82)             # her straw hat, hung on the porch post
h.add(loft([ring(0, .27, .25, 12), ring(.03, .27, .25, 12), ring(.055, .14, .13, 12), ring(.15, .11, .10, 12), ring(.17, .05, .05, 12)], 'straw', fold=0, tint=lambda l, i, b: linear(['straw', 'strawDeep'][(i + l) % 2])).at(hat))
h.add(loft([ring(.050, .150, .140, 12), ring(.090, .140, .130, 12)], 'coral', caps=(False, False), fold=0, ink=False).at(hat))

C = T(-.86, 0, BACK)                                                 # the chimney
h.add(box(.40, 1.20, .36, 0xb4583f, fold=.014).at(C @ T(0, 4.02, 0)), box(.50, .12, .46, 0x96452f, fold=.010).at(C @ T(0, 4.66, 0)), box(.24, .14, .22, 'leatherDeep', fold=0).at(C @ T(0, 4.76, 0)))
for i in range(4): h.add(box(.415, .022, .375, 0xd9907a, fold=0, ink=False).at(C @ T(0, 4.08 + i * .14, 0)))
SIGN = T(.86, 4.56, BACK); h.add(bar((.86, TOP + .20, BACK), SIGN.translation, .045, .045, 'wood', ink=True))
for i in range(6):                                                    # a paper pinwheel that turns with the wind
    a = math.radians(i * 60); d, e = Vector((math.sin(a), math.cos(a), 0)), Vector((math.cos(a), -math.sin(a), 0)); c, l = linear(['coral', 'goldPale', 'card'][i % 3]), linear(['blush', 'starlight', 'crystalLight'][i % 3])
    h.sign.append(Piece([SIGN @ (v + Vector((0, 0, .06))) for v in (Vector(), d * .40, d * .34 + e * .22 + Vector((0, 0, .02)), d * .14 + e * .10 + Vector((0, 0, .09)))], [[0, 1, 3], [1, 2, 3], [0, 2, 1], [0, 3, 2], [3, 1, 0], [3, 2, 1]], [c, l, c * .8, c * .9, c * .8, l * .8], ink=False))
h.sign.append(loft([ring(0, .055, sides=6), ring(.05, .035, sides=6)], 'gold', fold=0, ink=False).at(SIGN @ T(0, 0, .12) @ R('x', 90)))
h.finish('home-anne', tuple(SIGN.translation), sign_glows=False)
