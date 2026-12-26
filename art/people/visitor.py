"""The visitor: a small traveller with a long scarf, a boy or a girl. The coat takes the colour the visitor picks."""
from figure import *

BROWN, LIGHT = 0x6a4a36, 0x8d6748
head = face() + eyes('leather', 'leatherDeep', BROWN) + mouth('smile')
def fringe(hair):
    for a, end, w, flick, twist in [(-62, 94, .14, .03, -8), (-42, 84, .145, .025, 10), (-18, 76, .15, .015, 22), (8, 74, .15, .015, 26), (32, 80, .145, .02, 20), (52, 90, .14, .03, 8), (68, 96, .13, .03, 4)]: hair.leaf(a, 12, end, w, flick, twist, .266)
    return hair
top = fringe(Hair(BROWN, LIGHT).cap(back=False))
for a, end, w, flick, twist in [(-84, 74, .19, .03, 20), (80, 74, .19, .03, 18), (-126, 78, .20, .03, 18), (128, 78, .20, .03, 18), (176, 82, .21, .03, 18)]: top.leaf(a, 4, end, w, flick, twist, .278, rise=.008)
head += top.pieces
crop = Hair(BROWN, LIGHT, low=-.10).cap()
for a, end, w, flick, twist in [(180, 116, .18, .05, 10), (150, 114, .17, .06, 8), (210, 114, .17, .06, 12), (122, 110, .16, .07, 8), (238, 110, .16, .07, 12), (96, 106, .13, .06, 6), (264, 106, .13, .06, 8)]: crop.leaf(a, 48, end, w, flick, twist, .264)
# Hers falls to the shoulder blades, half of it tied back with a ribbon the colour of the scarf.
long = Hair(BROWN, LIGHT, low=-.20).cap()
for a, y, w in [(180, -.40, .21), (152, -.385, .20), (208, -.385, .20), (125, -.35, .18), (235, -.35, .18), (166, -.42, .15), (194, -.42, .15)]:
    path = [(.225, .10), (.268, -.03), (.282, -.16), (.268, (y - .16) / 2 - .02), (.275, y)]
    long.along([Vector(around(a, r, h)) for r, h in path], w)
for s in (-1, 1):                                                    # a lock before each shoulder, and longer lashes
    long.along([Vector(on_head(s * x, h, z)) for x, h, z in ((.205, .10, .080), (.248, -.02, .085), (.252, -.14, .080), (.232, -.25, .105), (.215, -.335, .125))], .105)
    long.pieces.append(flat([(s * x, h) for x, h in ((.030, .034), (.064, .052), (.046, .026), (.058, .028), (.040, .012))], .007, 'ink', T(*on_head(s * .074, -.034, .206))))
knot = T(*on_head(0, .075, -.292)) @ R('x', 8)
for s in (-1, 1): long.pieces += [ridge([Vector((0, 0, 0)), Vector((s * .070, .034, -.016)), Vector((s * .125, .016, -.004))], [.030, .088, .070], (0, 0, .3), .014, 'gold', 'goldPale').at(knot), sheet([(s * .006, 0), (s * .066, -.128), (s * .036, -.118), (s * .020, -.140)], .012, 'goldPale', edge='gold', fold=.003).at(knot)]
long.pieces.append(box(.040, .044, .030, 'gold', fold=.003).at(knot @ T(0, 0, -.012)))

white = 0xffffff; SHORT = [(.300, .238, .204, 16, .06), (.420, .200, .166, 13, .02), (.560, .182, .140, 12, 0), (.700, .188, .134, 13, 0), (.790, .186, .130, 17, 0), (.845, .128, .100, 26, 0)]
coat = Coat(white, 0xcfcfcf, SHORT); trim = Coat(white, 0xcfcfcf, SHORT); trim.pieces = []; trim.trim('card', hem=.022, front=.018)
body = trim.pieces + torso('card') + buttons((.60, .53, .46), 'gold', .128) + belt('leather', .395)
def loop(y, r, tall, color, turn=0):                                 # the long scarf that never quite lies still
    row = lambda h, k: [Vector((math.sin(a) * r * k, y + h - .016 * math.cos(a + turn), math.cos(a) * r * k * .92)) for a in (i / 10 * math.tau for i in range(10))]
    return loft([row(-tall * .5, .90), row(-tall * .1, 1.06), row(tall * .35, 1.0), row(tall * .5, .78)], color, caps=(False, False), fold=.004)
body += [loop(.850, .166, .080, 'gold'), loop(.900, .146, .065, 'goldPale', .7)]
tails = [strip(path, w, .016, ('gold', 'goldPale'), up=(0, .3, -1)) for path, w in (([(-.060, .850, -.155), (-.115, .760, -.235), (-.105, .630, -.270), (-.150, .500, -.330), (-.135, .380, -.350)], .085), ([(.030, .850, -.160), (.060, .740, -.225), (.030, .620, -.262), (.070, .510, -.300)], .080))]
satchel = T(.200, .430, .060) @ R('y', 62)
body += [box(.150, .125, .065, 'leather', fold=.004).at(satchel), sheet([(-.080, .066), (.080, .066), (.080, .0), (0, -.026), (-.080, .0)], .012, 'leatherDeep', fold=.003).at(satchel @ T(0, 0, .037)), flat(round_shape(.010, .010, 6), .046, 'gold', satchel @ T(0, -.010, 0)), bar((-.125, .800, .112), (.150, .500, .145), .026, .012, 'leather', ink=True)]
jacket = [piece for piece in lapels(0xf2f2f2, edge='card')]
pleat = lambda y, rx, rz, deep: [Vector((math.sin(t) * rx * k, y, math.cos(t) * rz * k)) for t, k in ((i / 22 * math.tau, 1 - deep * (i % 2)) for i in range(22))]
skirt = [loft([pleat(.225, .268, .238, .10), pleat(.310, .222, .190, .07), pleat(.440, .164, .134, 0)], 'ivory', caps=(False, False), fold=.003), flip(loft([pleat(.227, .258, .228, .10), pleat(.310, .214, .182, .07)], 'card', caps=(False, False), fold=0, ink=False)),
         loft([pleat(.240, .266, .236, .10), pleat(.256, .258, .228, .10)], 'gold', caps=(False, False), fold=0, ink=False)]
def arm(pose): s = sleeve(pose, white, 0xf0f0f0, None, None, inner=None); plain = sleeve(pose, white, None, 'card'); return s, plain[1:]
pose_l, pose_r = relaxed(), relaxed(1)
(sleeve_l, hand_l), (sleeve_r, hand_r) = arm(pose_l), arm(pose_r)
person('visitor', body, head, hand_l, hand_r, leg(-1, 0x5a5f73, 'leather', 'card'), leg(1, 0x5a5f73, 'leather', 'card'), {
    'scarf': ((0, .860, -.150), 'body', tails), 'body:coat': (None, None, coat.pieces + jacket), 'armL:coat': (None, None, sleeve_l), 'armR:coat': (None, None, sleeve_r),
    'boy-hair': (tuple(H), 'head', crop.pieces), 'girl-hair': (tuple(H), 'head', long.pieces), 'girl-skirt': ((0, 0, 0), 'body', skirt),
})
