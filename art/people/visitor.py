"""The visitor: a boy or a girl in one of four outfits. The `coat` parts take the colour the visitor picks."""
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
knot = T(*on_head(0, .030, -.292)) @ R('x', 8)
for s in (-1, 1): long.pieces += [ridge([Vector((0, 0, 0)), Vector((s * .070, .034, -.016)), Vector((s * .125, .016, -.004))], [.030, .088, .070], (0, 0, .3), .014, 'gold', 'goldPale').at(knot), sheet([(s * .006, 0), (s * .066, -.128), (s * .036, -.118), (s * .020, -.140)], .012, 'goldPale', edge='gold', fold=.003).at(knot)]
long.pieces.append(box(.040, .044, .030, 'gold', fold=.003).at(knot @ T(0, 0, -.012)))

white, soft, lining = 0xffffff, 0xe9e9e9, 0xcfcfcf                     # what the picked colour is laid over
parts = {}
pose_l, pose_r = relaxed(), relaxed(1)
def arms(outfit, cuff=None, trim='card', wide=1.0):
    """The sleeve wears the picked colour; its trim and the hand do not."""
    for joint, pose in (('armL', pose_l), ('armR', pose_r)):
        pieces = sleeve(pose, white, cuff or soft, trim, wide=wide, inner=None); own = 1 if cuff else 2
        parts[f'{outfit}-{joint}'] = (tuple(SL if joint == 'armL' else SR), joint, pieces[own:]); parts[f'{outfit}-{joint}:coat'] = (None, None, pieces[:own])
def legs(outfit, make):
    for joint, side in (('legL', -1), ('legR', 1)): parts[f'{outfit}-{joint}'] = ((side * .082, .42, 0), joint, make(side))
def wear(outfit, body, coat, tails=None, hat=None):
    parts[f'{outfit}-body'] = ((0, 0, 0), 'body', body); parts[f'{outfit}-body:coat'] = (None, None, coat)
    if tails: parts[f'{outfit}-scarf'] = ((0, .860, -.150), 'body', tails)
    if hat: parts[f'{outfit}-hat'] = (tuple(H), 'head', hat)
def skirt(outfit, color, line, low=.225, wide=.268, waist=.440):
    pleat = lambda y, r, deep: [Vector((math.sin(t) * r * k, y, math.cos(t) * r * .87 * k)) for t, k in ((i / 22 * math.tau, 1 - deep * (i % 2)) for i in range(22))]
    at = lambda y: wide + (.164 - wide) * (y - low) / (waist - low); middle = low + (waist - low) * .4
    parts[f'girl-{outfit}-skirt'] = ((0, 0, 0), 'body', [loft([pleat(low, wide, .10), pleat(middle, at(middle) - .004, .07), pleat(waist, .164, 0)], color, caps=(False, False), fold=.003),
        flip(loft([pleat(low + .002, wide - .010, .10), pleat(middle, at(middle) - .012, .07)], 'card', caps=(False, False), fold=0, ink=False)),
        loft([pleat(low + .015, at(low + .015) + .003, .10), pleat(low + .031, at(low + .031) + .003, .10)], line, caps=(False, False), fold=0, ink=False)])
def loop(y, r, tall, color, turn=0):                                 # a scarf wound round the neck
    row = lambda h, k: [Vector((math.sin(a) * r * k, y + h - .016 * math.cos(a + turn), math.cos(a) * r * k * .92)) for a in (i / 10 * math.tau for i in range(10))]
    return loft([row(-tall * .5, .90), row(-tall * .1, 1.06), row(tall * .35, 1.0), row(tall * .5, .78)], color, caps=(False, False), fold=.004)
def tails(a, b, first=.085, second=.080):                            # and its two ends, which never quite lie still
    return [strip(path, w, .016, (a, b), up=(0, .3, -1)) for path, w in (([(-.060, .850, -.155), (-.115, .760, -.235), (-.105, .630, -.270), (-.150, .500, -.330), (-.135, .380, -.350)], first), ([(.030, .850, -.160), (.060, .740, -.225), (.030, .620, -.262), (.070, .510, -.300)], second))]
SHORT = [(.300, .238, .204, 16, .06), (.420, .200, .166, 13, .02), (.560, .182, .140, 12, 0), (.700, .188, .134, 13, 0), (.790, .186, .130, 17, 0), (.845, .128, .100, 26, 0)]
def coat_and_trim(levels, *colors, **options):
    coat, trim = Coat(white, lining, levels), Coat(white, lining, levels); trim.pieces = []
    return coat, trim.trim(*colors, **options)

# ---- The traveller: an open coat, a long gold scarf and a satchel ------------
coat, trim = coat_and_trim(SHORT, 'card', hem=.022, front=.018)
satchel = T(.200, .430, .060) @ R('y', 62)
wear('traveller', trim.pieces + torso('card') + buttons((.60, .53, .46), 'gold', .128) + belt('leather', .395) + [loop(.850, .166, .080, 'gold'), loop(.900, .146, .065, 'goldPale', .7),
    box(.150, .125, .065, 'leather', fold=.004).at(satchel), sheet([(-.080, .066), (.080, .066), (.080, .0), (0, -.026), (-.080, .0)], .012, 'leatherDeep', fold=.003).at(satchel @ T(0, 0, .037)),
    flat(round_shape(.010, .010, 6), .046, 'gold', satchel @ T(0, -.010, 0)), bar((-.125, .800, .112), (.150, .500, .145), .026, .012, 'leather', ink=True)],
    coat.pieces + lapels(0xf2f2f2, edge='card'), tails('gold', 'goldPale'))
arms('traveller'); legs('traveller', lambda side: leg(side, 0x5a5f73, 'leather', 'card')); skirt('traveller', 'ivory', 'gold')

# ---- Today: a hooded sweater, a backpack, jeans and white shoes ---------------
DENIM, DENIM_LIGHT, PACK, PACK_DEEP = 0x4f6a90, 0x8ba3c0, 0x3d4a6e, 0x2d3756
oval = lambda y, rx, rz, cz=0: ring(y, rx, rz, 12, 15, cz=cz)
sweater = [loft([oval(.410, .206, .172), oval(.560, .204, .164), oval(.700, .200, .146), oval(.790, .190, .132), oval(.850, .122, .098)], white, caps=(False, False), fold=.004, wear=.2),
           loft([oval(.372, .180, .148), oval(.418, .196, .162)], soft, caps=(False, False), fold=0),
           sheet([(-.115, .0), (.115, .0), (.115, .045), (.075, .105), (-.075, .105), (-.115, .045)], .014, soft, edge=lining, fold=.003).at(T(0, .432, .176) @ R('x', -3)),
           loft([oval(.735, .050, .020, -.180), oval(.775, .125, .066, -.180), oval(.850, .160, .092, -.166), oval(.915, .150, .080, -.150), oval(.905, .110, .050, -.140)], white, caps=(True, False), fold=.004, wear=.2)]
sweater += collar(white, lining, None, high=.893, wide=.180, lift=.026, gap=26)
pack = T(0, .575, -.222) @ R('x', 5)
bag = [loft([[(x * w, y, z * d - (d - .055)) for x, z in ((-1, 1), (1, 1), (1, -.5), (.7, -1), (-.7, -1), (-1, -.5))] for y, w, d in ((-.140, .125, .060), (-.060, .135, .072), (.090, .130, .066), (.145, .095, .045))], PACK, fold=.005).at(pack),
       box(.170, .110, .040, PACK_DEEP, fold=.005).at(pack @ T(0, -.062, -.098)), flat(star(5, .030, .013), 0, 'goldPale', pack @ T(0, -.060, -.121) @ R('y', 180)), bar((-.030, .150, -.030), (.030, .150, -.030), .014, .014, PACK_DEEP).at(pack)]
for s in (-1, 1):
    path = [Vector((s * x, y, z)) for x, y, z in ((.105, .800, -.150), (.118, .858, -.030), (.126, .826, .090), (.134, .740, .143), (.148, .620, .152), (.198, .530, .094), (.219, .505, .010), (.186, .482, -.100), (.110, .470, -.172))]
    bag += ribbon(path, .034, PACK_DEEP, .014, ink=True)
    bag += [bar((s * .036, .846, .118), (s * .042, .715, .160), .010, .010, 'card'), flat(round_shape(.009, .012, 6), 0, 'goldPale', T(s * .042, .708, .164))]
wear('modern', torso('card')[1:] + [loft([ring(.835, .082, .078, 10), ring(.862, .076, .072, 10)], 'card', caps=(False, False), fold=0, ink=False)] + bag, sweater)
arms('modern', trim=None)
def sneakers(trousers, turned, high):
    def make(side):
        x = side * .082; foot = lambda y, rx, rz, cz: ring(y, rx, rz, 8, 22.5, cx=x, cz=cz)
        return [loft([ring(high, .064, .068, 7, cx=x), ring(.300, .068, .072, 7, cx=x), ring(.440, .078, .082, 7, cx=x)], trousers, fold=.003),
                loft([ring(high - .008, .073, .077, 7, cx=x), ring(high + .032, .074, .078, 7, cx=x)], turned, fold=0),
                loft([foot(.0, .076, .120, .036), foot(.030, .080, .126, .036)], 'card', fold=.003), loft([foot(.026, .0805, .1265, .036), foot(.034, .0805, .1265, .036)], 'coral', caps=(False, False), fold=0, ink=False),
                loft([foot(.030, .072, .116, .036), foot(.080, .066, .096, .024), foot(.125, .056, .062, 0)], 'ivory', fold=.003)] + [bar((x - .026, y, z), (x + .026, y, z), .009, .008, 'slate', up=(0, 1, .8)) for y, z in ((.082, .112), (.098, .088))]
    return make
legs('boy-modern', sneakers(DENIM, DENIM_LIGHT, .105)); legs('girl-modern', sneakers(0x3b4360, 'card', .130)); skirt('modern', DENIM, DENIM_LIGHT, low=.268, wide=.246)

# ---- Out of an old tale: a wizard's hat, a tunic and a cloak that catches the wind ----
CLOTH, CLOTH_DEEP = 0x554c7c, 0x3b3459
TUNIC = [(.265, .238, .206, 9, .05), (.400, .186, .154, 7, .02), (.560, .176, .136, 7, 0), (.700, .186, .134, 8, 0), (.790, .186, .130, 14, 0), (.845, .128, .100, 26, 0)]
tunic = Coat('ivory', CLOTH_DEEP, TUNIC).trim('gold', hem=.020, front=.016)
mantle, trim = coat_and_trim([(.640, .272, .200, 32, .05), (.780, .214, .156, 24, 0), (.850, .130, .106, 24, 0)], 'gold', hem=.016, front=.013)
clasp = T(0, .826, .166)
body = tunic.pieces + trim.pieces + torso(CLOTH) + belt('leatherDeep', .410) + [flat(star(4, .036, .013), .012, 'goldPale', T(0, .430, .150)), sheet(round_shape(.034, .034, 8), .014, 'gold', edge='goldPale', fold=.003).at(clasp), flat(star(4, .026, .009), .010, 'crystalLight', clasp)]
collars = collar(white, lining, None, high=.925, wide=.240, lift=.012, gap=44)
top = [Vector((math.sin(math.radians(a)) * .242, .927 + .012 * (1 - math.cos(math.radians(a))) / 2, math.cos(math.radians(a)) * .223)) for a in (44 + 34 * i for i in range(9))]
body += [bar(a, b, .016, .014, 'gold', up=outward(a + b)) for a, b in zip(top, top[1:])]
turns = [118 + 124 * i / 10 for i in range(11)]
def fall(y, r, deep, out=0.0): return [Vector((math.sin(math.radians(a)) * (r * (1 - deep * (i % 2)) + out), y, math.cos(math.radians(a)) * (r * (1 - deep * (i % 2)) + out))) for i, a in enumerate(turns)]
FOLDS = [(.215, .390, .10), (.330, .345, .09), (.520, .275, .06), (.700, .222, .03), (.855, .158, 0)]
cloak = [loft([fall(*row) for row in FOLDS], white, closed=False, fold=.004, wear=.2)]
inside = [flip(loft([fall(*row, -.012) for row in FOLDS], CLOTH_DEEP, closed=False, fold=0, ink=False))] + ribbon(fall(.228, .386, .10, .006), .024, 'gold')
for i, y, size in ((2, .300, .022), (5, .345, .034), (8, .300, .022), (3, .420, .014), (7, .430, .014)):    # stars along the hem, the brightest in the middle
    t = (y - .215) / .115 if y < .33 else (y - .33) / .19; low, high = FOLDS[0 if y < .33 else 1], FOLDS[1 if y < .33 else 2]
    p = fall(y, low[1] + (high[1] - low[1]) * t, low[2] + (high[2] - low[2]) * t, .012)[i]; inside.append(flat(star(4, size, size * .32), 0, 'goldPale', Matrix.Translation(p) @ R('y', turns[i])))
hat = T(*on_head(0, .152, -.024)) @ R('x', -7) @ R('z', 6); n = 18
def round_hat(r, y, x=0.0, z=0.0, wave=0.0): return [(x + math.sin(i / n * math.tau) * r, y + wave * math.sin(i / n * math.tau * 3), z + math.cos(i / n * math.tau) * r) for i in range(n)]
felt = [loft([round_hat(.432, -.034, wave=.020), round_hat(.424, -.014, wave=.020), round_hat(.335, .018, wave=.010), round_hat(.262, .030), round_hat(.240, .095), round_hat(.172, .185, .010, -.010), round_hat(.098, .262, .036, -.030), round_hat(.052, .305, .086, -.055), round_hat(.004, .296, .160, -.080)], white, caps=(False, True), fold=.003, wear=.2)]
band = [flip(loft([round_hat(.428, -.036, wave=.020), round_hat(.335, .006, wave=.010), round_hat(.255, .016)], CLOTH_DEEP, caps=(False, False), fold=0, ink=False)).at(hat), loft([round_hat(.265, .032), round_hat(.249, .080)], CLOTH, caps=(False, False), fold=0, ink=False).at(hat),
        sheet(star(5, .056, .025), .014, 'goldPale', edge='gold', fold=.003).at(hat @ R('y', 24) @ T(0, .062, .264) @ R('x', -10)), loft([ring(-.022, .004, sides=6), ring(0, .022, sides=6), ring(.022, .004, sides=6)], 'gold', fold=0).at(hat @ T(.166, .288, -.082))]
wear('fantasy', body, mantle.pieces + collars, inside, band)
parts['fantasy-scarf:coat'] = (None, None, cloak); parts['fantasy-hat:coat'] = (None, None, [piece.at(hat) for piece in felt])
arms('fantasy', trim='gold', wide=1.14); legs('fantasy', lambda side: leg(side, CLOTH, 'leatherDeep', 'gold')); skirt('fantasy', 'ivory', 'gold', low=.180, wide=.244)

# ---- The aviator: a flying jacket with a fleece collar, goggles and a white scarf ----
JACKET = [(.415, .206, .172, 5, 0), (.560, .200, .160, 5, 0), (.700, .196, .142, 8, 0), (.790, .190, .132, 16, 0), (.845, .128, .100, 28, 0)]
jacket = Coat(white, lining, JACKET); front = Coat(white, lining, JACKET); front.pieces = []
body = torso('card') + shirt() + [loft([oval(.376, .184, .152), oval(.422, .200, .166)], 'leather', caps=(False, False), fold=.002), flat([(-.022, -.018), (.022, -.018), (.022, .018), (-.022, .018)], 0, 'gold', T(0, .399, .165)), bar((0, .425, .174), (0, .690, .148), .014, .010, 'goldPale')]
fleece = [(s * x, y) for s in (1,) for x, y in ((.046, .872), (.150, .862), (.186, .800), (.150, .738), (.092, .690), (.040, .742))]
for s in (-1, 1):
    body.append(sheet([(s * x, y) for x, y in fleece], .030, 'ivory', edge='card', fold=.005).at(T(0, 0, .150)))
    body.append(ridge([Vector((s * .012 + .105, .632, .170)), Vector((s * .045 + .105, .646, .168)), Vector((s * .078 + .105, .640, .158))], [.022, .030, 0], (.105, .63, 0), .010, 'gold', 'goldPale'))
    pocket = T(s * .108, .505, .164) @ R('y', s * 26); body += [sheet([(-.044, -.042), (.044, -.042), (.044, .030), (-.044, .030)], .012, 'leather', fold=.003).at(pocket), flat(round_shape(.007, .007, 6), .008, 'gold', pocket @ T(0, .014, 0))]
body += [flat(star(5, .018, .008), .010, 'goldPale', T(.105, .634, .172))] + collar('ivory', 'card', None, high=.905, wide=.200, lift=.020, gap=74) + [loop(.888, .142, .070, 'card')]
goggle = T(*on_head(0, .100, 0)) @ R('x', -9)
strap = lambda y, r: [goggle @ Vector((math.sin(a) * r, y, math.cos(a) * r * .97)) for a in (i / 16 * math.tau for i in range(16))]
eyewear = [loft([strap(-.018, .289), strap(.018, .285)], 'leatherDeep', caps=(False, False), fold=0), bar((-.026, 0, .303), (.026, 0, .303), .018, .016, 'gold').at(goggle)]
for s in (-1, 1):
    m = goggle @ T(s * .086, .004, .277) @ R('y', s * 17)
    rim = [[(math.sin(-a) * r * 1.12, math.cos(a) * r, z) for a in (i / 10 * math.tau for i in range(10))] for r, z in ((.066, -.010), (.066, .026), (.050, .034), (.048, .018))]
    eyewear += [loft(rim, 'leather', caps=(False, False), fold=.003).at(m), sheet(round_shape(.056, .050, 10), .010, 0x9fd4dc, edge='gold', ink=False).at(m @ T(0, 0, .016)), flat([(-.030, .004), (-.012, .034), (.002, .034), (-.020, -.002)], .024, 'card', m)]
wear('pilot', body, jacket.pieces, tails('card', 'ivory', .080, .072), eyewear)
arms('pilot', cuff='ivory', trim=None, wide=1.05); legs('pilot', lambda side: leg(side, 0xb89d74, 'leather', 'leatherDeep'))

parts['boy-hair'], parts['girl-hair'] = (tuple(H), 'head', crop.pieces), (tuple(H), 'head', long.pieces)
person('visitor', [], head, [], [], [], [], parts, choices=(('boy', 'girl'), ('traveller', 'modern', 'fantasy', 'pilot')))
