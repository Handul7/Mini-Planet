"""Anne of the forest atelier: copper braids, a straw hat with a wild rose, a hooded cape and a great brush."""
from figure import *

hair = Hair('ember', 'emberLight').cap()
for a, end, w, flick, twist in [(180, 118, .19, .02, 0), (150, 118, .18, .02, 8), (210, 118, .18, .02, -8), (120, 116, .17, .02, 8), (240, 116, .17, .02, -8), (96, 118, .14, .02, 4), (264, 118, .14, .02, -4)]:
    hair.leaf(a, 40, end, w, flick, twist, .262)
for a, end, w, flick, twist in [(-64, 104, .13, .03, -8), (-44, 86, .145, .025, -12), (-22, 78, .145, .02, -14), (2, 82, .13, .015, 10), (24, 78, .145, .02, 14), (46, 87, .145, .025, 12), (66, 104, .13, .03, 8)]:
    hair.leaf(a, 14, end, w, flick, twist, .268)
head = face(ears='pointed', freckles=0xc98262) + eyes(0x8a9a3c, 0x4d6128, 'ember', brow_tilt=3) + mouth('open') + hair.pieces
for side in (-1, 1):                                                 # two long plaits over the shoulders
    path = [Vector(on_head(side * .215, -.10, .03)), Vector(on_head(side * .245, -.20, .085)), Vector(on_head(side * .225, -.30, .150)), Vector(on_head(side * .195, -.40, .175)), Vector(on_head(side * .180, -.49, .180))]
    for i in range(len(path) - 1):
        for k, (dx, tone) in enumerate(((-1, 'ember'), (1, 'emberLight'))):
            c = path[i].lerp(path[i + 1], .28 + k * .44); r = .046 - i * .0035
            head.append(loft([ring(-.040, r * .35, sides=6), ring(-.008, r * 1.1, r * .9, 6), ring(.020, r, r * .85, 6), ring(.046, r * .3, sides=6)], tone, fold=0).at(Matrix.Translation(c + Vector((dx * .012, 0, 0))) @ R('z', dx * 34)))
    tie = path[-1]
    head += [loft([ring(-.012, .030, sides=7), ring(.016, .030, sides=7)], 'gold', fold=0).at(Matrix.Translation(tie)), lock(tie + Vector((0, -.01, 0)), tie + Vector((side * .01, -.05, .01)), tie + Vector((side * .025, -.095, .0)), .060, .022, tie - Vector((0, 0, .2)), 'ember', light='emberLight')]
hat = T(*on_head(0, .125, -.020)) @ R('x', -13) @ R('z', 7)
weave = lambda level, i, b: linear(['straw', 'strawDeep'][(i + level) % 2]) * (1.0 + .05 * (level % 2))
n = 20; wave = lambda i: .020 * math.sin(i / n * math.tau * 3)
def brim(r, y, w=0.0): return [(math.sin(i / n * math.tau) * r, y + w * wave(i) * 50 * .02, math.cos(i / n * math.tau) * r) for i in range(n)]
head.append(loft([brim(.445, -.040, 1.4), brim(.435, -.016, 1.4), brim(.330, .020, .7), brim(.218, .040), brim(.212, .125), brim(.172, .178), brim(.060, .196)], 'straw', caps=(False, True), fold=.003, tint=weave).at(hat))
head.append(flip(loft([brim(.440, -.042, 1.4), brim(.330, .006, .7), brim(.215, .020)], 'strawDeep', caps=(False, False), fold=0, ink=False)).at(hat))
head.append(loft([brim(.221, .040), brim(.219, .088)], 'leather', caps=(False, False), fold=0, ink=False).at(hat))
bloom = hat @ T(.165, .085, .185) @ R('y', 40) @ R('x', -10)
for a in range(5): head.append(ridge([Vector((0, 0, 0)), Vector((math.sin(a * 1.2566) * .040, math.cos(a * 1.2566) * .040, .012)), Vector((math.sin(a * 1.2566) * .076, math.cos(a * 1.2566) * .076, .004))], [.030, .066, 0], (0, 0, -.3), .010, 'card', 0xffe9ea).at(bloom))
head.append(loft([ring(0, .018, sides=6), ring(.018, .010, sides=6)], 'gold', fold=0, ink=False).at(bloom @ R('x', 90)))
for x, y, a in ((-.085, .02, 70), (-.060, .060, 30), (.080, .040, -50), (.075, -.030, -100), (-.075, -.045, 120), (.010, .085, -8)):
    d = Vector((math.sin(math.radians(-a)), math.cos(math.radians(-a)), 0)); p = Vector((x, y, -.010)) * .7
    head.append(ridge([p, p + d * .055 + Vector((0, 0, .016)), p + d * .110], [.022, .048, 0], (0, 0, -.3), .010, 'sageDeep', 'leaf').at(bloom))
for x, y in ((.115, .070), (.135, .020), (-.120, .055)): head.append(loft([ring(-.012, .006, sides=5), ring(0, .015, sides=5), ring(.012, .006, sides=5)], 'coral', fold=0, ink=False).at(bloom @ T(x * .8, y, 0)))

DRESS = [(.200, .262, .232, 3, .10), (.340, .214, .186, 3, .07), (.500, .160, .134, 3, .01), (.560, .152, .126, 3, 0), (.700, .162, .124, 3, 0), (.845, .110, .090, 6, 0)]
dress = Coat('sageSoft', 'sageDeep', DRESS).trim('card', hem=.030, front=0)
for i in range(7): dress.badge(.07 + i * .1433, .285, star(5, .017, .008, i * 13), ['card', 'goldPale', 'coral'][i % 3])
CAPE = [(.530, .290, .232, 30, .08), (.660, .254, .186, 24, .04), (.780, .206, .150, 20, 0), (.850, .128, .104, 24, 0)]
cape = Coat('sage', 'sageDeep', CAPE).trim('gold', hem=.014, front=.012)
for t in (.10, .30, .5, .70, .90): cape.pieces += [flat([(-.004, -.045), (.004, -.045), (.003, .045), (-.003, .045)], 0, 'goldPale', Matrix.Translation(cape.at(t, .605, .010)) @ R('y', math.degrees(math.atan2(cape.at(t, .605).x, cape.at(t, .605).z))))]
for t in (.10, .30, .5, .70, .90):
    for s in (-1, 1): cape.badge(t + s * .016, .618, [(0, -.020), (s * .024, .010), (0, .012)], 'goldPale', .010)
body = dress.pieces + cape.pieces + torso('sageSoft') + shirt() + collar('sage', 'sageDeep', None, high=.905, wide=.205, lift=.055, gap=44)
body.append(loft([ring(.505, .172, .145, 10), ring(.560, .166, .138, 10)], 'leather', caps=(False, False), fold=0))
for s in (-1, 1): body.append(sheet([(0, .010), (s * .070, .046), (s * .078, -.030), (0, -.012)], .016, 'coral', edge='card', fold=.003).at(T(0, .836, .162)))     # the scented ribbon
for s in (-1, 1): body.append(sheet([(s * .004, 0), (s * .034, -.095), (s * .012, -.082), (-s * .002, -.100)], .012, 'coral', edge='card').at(T(0, .830, .166)))
bag = T(-.205, .440, .075) @ R('y', -62)
body += [box(.170, .135, .070, 'leather', fold=.004).at(bag), sheet([(-.090, .072), (.090, .072), (.090, .0), (0, -.030), (-.090, .0)], .012, 'leatherDeep', fold=.003).at(bag @ T(0, 0, .040)), flat(round_shape(.010, .010, 6), .050, 'gold', bag @ T(0, -.012, 0)), box(.140, .150, .016, 'card', fold=0).at(bag @ T(.004, .030, -.004)), bar((.130, .800, .118), (-.150, .520, .150), .026, .012, 'leather', ink=True)]
pose = raised(); palm = pose[3]; brush = Matrix.Translation(palm) @ R('z', -14) @ R('x', 12)
wand = [loft([ring(-.30, .008, sides=6), ring(-.20, .017, sides=6), ring(.130, .014, sides=6)], 'wood', fold=0).at(brush), loft([ring(.120, .020, sides=7), ring(.185, .026, sides=7)], 'gold', fold=.002).at(brush), loft([ring(.180, .024, sides=7), ring(.235, .046, sides=7), ring(.300, .034, sides=7), ring(.375, .002, sides=7)], 'ivory', fold=.002, tint=lambda l, i, b: [linear('ivory'), linear('sageSoft'), linear(0x7fb6c9)][l] * (1.05 if i % 2 else .95)).at(brush)]
person('anne', body, head, sleeve(relaxed(), 'card', 'sageSoft', 'sageDeep', inner=None), sleeve(pose, 'card', 'sageSoft', 'sageDeep', inner=None) + wand, leg(-1, 'ivory', 'leather', 'sage'), leg(1, 'ivory', 'leather', 'sage'))
