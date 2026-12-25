"""The visitor: a small traveller with a long scarf. The coat takes the colour the visitor picks."""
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
bob = Hair(BROWN, LIGHT, low=-.20).cap()
for a, end, w, flick, twist in [(180, 136, .20, -.02, 0), (152, 136, .19, -.02, 6), (208, 136, .19, -.02, -6), (124, 134, .18, -.02, 6), (236, 134, .18, -.02, -6), (98, 130, .16, -.01, 6), (262, 130, .16, -.01, -6), (80, 126, .12, -.01, 2), (280, 126, .12, -.01, -2)]: bob.leaf(a, 44, end, w, flick, twist, .284)
bun = Hair(BROWN, LIGHT, low=-.10).cap()
for a in (100, 126, 153, 180, 207, 234, 260): bun.leaf(a, 100, 34, .16, .02, 0, .262)
knot = Vector(on_head(.01, .27, -.100))
for i in range(7): a = i / 7 * math.tau; bun.pieces.append(ridge([knot + Vector((math.cos(a) * .030, math.sin(a) * .030 + .010, .060)), knot + Vector((math.cos(a) * .096, math.sin(a) * .090 + .010, .010)), knot + Vector((math.cos(a + .5) * .070, math.sin(a + .5) * .066 + .010, -.070)), knot + Vector((math.cos(a + .8) * .010, math.sin(a + .8) * .010 + .010, -.090))], [.05, .085, .06, 0], knot, .030, BROWN, LIGHT))
bun.pieces += [loft([ring(-.012, .072, sides=8), ring(.012, .070, sides=8)], 'gold', fold=0).at(Matrix.Translation(knot + Vector((0, -.062, .030))) @ R('x', -25))]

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
CAPE = [(.500, .312, .262, 26, .08), (.640, .268, .206, 22, .03), (.780, .210, .152, 18, 0), (.850, .134, .106, 24, 0)]
cape = Coat(white, 0xcfcfcf, CAPE); hem = Coat(white, 0xcfcfcf, CAPE); hem.pieces = []; hem.trim('card', hem=.016, front=0)
vest = []
for s in (-1, 1): vest.append(sheet([(s * .012, .800), (s * .120, .846), (s * .172, .760), (s * .170, .470), (s * .020, .440)], .016, 0x9a7458, edge='card', fold=.003).at(T(0, 0, .148)))
def arm(pose): s = sleeve(pose, white, 0xf0f0f0, None, None, inner=None); plain = sleeve(pose, white, None, 'card'); return s, plain[1:]
pose_l, pose_r = relaxed(), relaxed(1)
(sleeve_l, hand_l), (sleeve_r, hand_r) = arm(pose_l), arm(pose_r)
person('visitor', body, head, hand_l, hand_r, leg(-1, 0x5a5f73, 'leather', 'card'), leg(1, 0x5a5f73, 'leather', 'card'), {
    'scarf': ((0, .860, -.150), 'body', tails), 'body:coat': (None, None, coat.pieces), 'armL:coat': (None, None, sleeve_l), 'armR:coat': (None, None, sleeve_r),
    'hair-crop': (tuple(H), 'head', crop.pieces), 'hair-bob': (tuple(H), 'head', bob.pieces), 'hair-bun': (tuple(H), 'head', bun.pieces),
    'outfit-jacket:coat': ((0, 0, 0), 'body', jacket), 'outfit-cape': ((0, 0, 0), 'body', hem.pieces), 'outfit-cape:coat': ((0, 0, 0), 'body', cape.pieces), 'outfit-vest': ((0, 0, 0), 'body', vest),
})
