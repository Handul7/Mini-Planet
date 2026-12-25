"""Argos, warden of the stars: closed eyes under a deep hood, a robe of peacock eyes, orbs that watch, a bronze owl."""
from figure import *

hair = Hair('plum', 'plumLight', low=-.10).cap(back=False, grow=1.03)
for a, end, w, flick, twist in [(-52, 106, .17, .01, -10), (-26, 84, .17, .015, -22), (18, 86, .18, .015, 26), (46, 106, .17, .01, 10), (2, 72, .15, .015, 24)]: hair.leaf(a, 10, end, w, flick, twist, .262)
for side in (-1, 1):                                                 # long hair falls out of the hood over the robe
    for x, z, w, long in ((.176, .185, .105, -.60), (.215, .140, .090, -.50), (.140, .205, .065, -.46)):
        hair.along([Vector(on_head(side * x, .02, z)), Vector(on_head(side * (x + .022), -.14, z + .020)), Vector(on_head(side * (x + .010), -.28, z + .050)), Vector(on_head(side * (x + .026), -.42, z + .040)), Vector(on_head(side * (x - .005), long, z + .030))], w, thick=.024)
head = face('sand', ears=None, blush='violetSoft') + eyes(None, None, 'plum', closed=True, brow_tilt=-6) + mouth('calm') + hair.pieces
glow = []
for x, y in ((-.140, -.088), (-.118, -.120), (.128, -.112), (.150, -.080), (.110, -.140)): glow.append(flat(star(4, .012, .0035), .010, 'goldPale', T(*on_head(x, y, .188)) @ R('y', x * 110)))   # starlight on the cheeks

def hood_ring(z, rx, ry, y, open_=52, n=13, droop=0):
    """Rings run from the face to the back of the head, open below."""
    return [Vector(on_head(math.sin(a) * rx, y + math.cos(a) * ry + (droop if abs(a) < .3 else 0), z)) for a in (math.radians(-180 + open_ + (360 - 2 * open_) * i / (n - 1)) for i in range(n))]
RINGS = [hood_ring(.150, .275, .290, .005, 34, droop=.060), hood_ring(.080, .296, .312, .005, 30, droop=.050), hood_ring(-.050, .300, .318, .010, 24, droop=.040), hood_ring(-.170, .262, .285, .015, 18, droop=.050), hood_ring(-.265, .165, .200, .020, 12, droop=.060), hood_ring(-.330, .004, .006, .120, 4)]
hood = loft(RINGS, 'violet', closed=False, fold=.005, wear=.2); lining = loft([[p * 1 for p in r] for r in RINGS], 'night', closed=False, fold=0, ink=False)
lining.verts = [H + (v - H) * .955 + Vector((0, 0, .004)) for v in lining.verts]
n = (hood.verts[hood.faces[6][1]] - hood.verts[hood.faces[6][0]]).cross(hood.verts[hood.faces[6][2]] - hood.verts[hood.faces[6][0]])
if n.y < 0: hood = flip(hood)
else: lining = flip(lining)
head += [hood, lining] + [bar(a, b, .026, .020, 'gold', up=(a + b) * .5 - H) for a, b in zip(RINGS[0], RINGS[0][1:])]
def on_hood(level, i, out=.008): p = RINGS[level][i]; d = (p - H); d.z *= .4; d.normalize(); return p + d * out, d
def stitch(points, links, sizes):
    spots = [on_hood(*s) for s in points]
    for k, (p, d) in enumerate(spots):
        u = Vector((0, 0, 1)).cross(d).normalized(); w = d.cross(u); m = Matrix(((u.x, w.x, d.x, p.x), (u.y, w.y, d.y, p.y), (u.z, w.z, d.z, p.z), (0, 0, 0, 1)))
        head.append(flat(star(4, sizes[k], sizes[k] * .28), 0, 'goldPale', m))
    for a, b in links: head.append(bar(spots[a][0].lerp(spots[b][0], .2), spots[a][0].lerp(spots[b][0], .8), .005, .004, 'gold', up=spots[a][1]))
stitch([(1, 6), (2, 4), (2, 8), (3, 6), (3, 3), (3, 9), (4, 5)], [(1, 3), (3, 2), (1, 4), (2, 5), (3, 6)], [.060, .028, .028, .034, .022, .022, .022])

ROBE = [(.035, .330, .290, 7, .10), (.200, .292, .250, 6, .08), (.420, .226, .186, 5, .03), (.640, .196, .152, 5, 0), (.775, .204, .146, 12, 0), (.850, .134, .108, 22, 0)]
robe = Coat('violet', 'night', ROBE, n=17).trim('gold', hem=.026, front=.018)
def eye(t, y, size):                                                  # a peacock's eye
    for k, tone in ((1.0, 'gold'), (.78, 'tealSoft'), (.52, 'violetDeep')): robe.badge(t, y + (1 - k) * size * .20, round_shape(size * .72 * k, size * k, 10), tone, .007 + (1 - k) * .010)
    robe.badge(t, y + size * .12, round_shape(size * .20, size * .26, 6), 'goldPale', .016)
for t, y, s in ((.12, .160, .062), (.30, .165, .060), (.50, .160, .068), (.70, .165, .060), (.88, .160, .062), (.40, .345, .048), (.60, .345, .048), (.20, .345, .044), (.80, .345, .044)): eye(t, y, s)
robe.embroider([(.44, .60), (.50, .68), (.56, .60), (.50, .50)], [(0, 1), (1, 2), (2, 3), (3, 0)], 'goldPale', sizes={1: .034})
CAPE = [(.560, .286, .222, 20, .08), (.700, .252, .186, 18, .03), (.850, .142, .114, 22, 0)]
cape = Coat('violetDeep', 'night', CAPE).trim('gold', hem=.018, front=.014)
cape.embroider([(.12, .64), (.22, .60), (.34, .66), (.66, .66), (.78, .60), (.88, .64)], [(0, 1), (1, 2), (3, 4), (4, 5)], 'goldPale')
body = robe.pieces + cape.pieces + torso('violetDeep', 'sand') + [loft([ring(.850, .092, .086, 8), ring(.930, .088, .082, 8)], 'violetDeep', fold=.002), loft([ring(.922, .092, .086, 8), ring(.936, .091, .085, 8)], 'gold', fold=0, ink=False)]
chain = [Vector((-.170, .735, .150)), Vector((-.085, .690, .188)), Vector((0, .675, .200)), Vector((.085, .690, .188)), Vector((.170, .735, .150))]
body += [bar(a, b, .010, .008, 'gold') for a, b in zip(chain, chain[1:])]
clasp = T(0, .668, .206); body += [loft([[(-math.sin(a) * r, math.cos(a) * r, z) for a in (i / 12 * math.tau for i in range(12))] for r, z in ((.040, 0), (.040, .010), (.029, .010), (.028, 0))], 'gold', caps=(False, False), fold=0, ink=False).at(clasp), flat(star(4, .038, .008), .006, 'goldPale', clasp)]
for x in (-.170, .170): body += [loft([ring(-.075, .016, sides=6), ring(-.020, .012, sides=6), ring(.0, .004, sides=6)], 'gold', fold=0).at(T(x, .715, .158))]
def deep_sleeve(side):                                                 # the hands stay hidden, sleeve to sleeve
    s = SL if side < 0 else SR; points = [s + Vector((0, .045, 0)), s, s + Vector((side * .045, -.150, .035)), s + Vector((side * -.030, -.235, .175))]; d = (points[3] - points[2]).normalized()
    return [tube(points, [.030, .072, .092, .118], 'violet'), tube([points[3] - d * .004, points[3] + d * .018], [.122, .124], 'gold', fold=0, ink=False), tube([points[3] + d * .004, points[3] + d * .020], [.108, .100], 'night', fold=0, ink=False)]
def owl(m):                                                            # a vessel of bronze that remembers
    feather = lambda level, i, b: linear(['bronze', 'bronzeLight'][(i + level) % 2])
    out = [loft([ring(0, .034, .030, 8), ring(.050, .062, .054, 8), ring(.120, .056, .050, 8), ring(.150, .052, .046, 8)], 'bronze', fold=.002, tint=feather).at(m), loft([ring(.145, .050, .046, 8), ring(.185, .062, .052, 8), ring(.225, .052, .044, 8), ring(.240, .020, .018, 8)], 'bronzeLight', fold=.002).at(m)]
    for s in (-1, 1):
        out += [sheet([(s * .012, 0), (s * .044, 0), (s * .046, .036)], .014, 'bronzeDeep', ink=False).at(m @ T(0, .228, .010)), sheet([(s * .004, .012), (s * .034, .040), (s * .030, -.030), (s * .008, -.070)], .018, 'violetSoft', edge='gold', fold=.002).at(m @ T(s * .050, .095, -.004) @ R('y', s * 58))]
        out += [flat(round_shape(.022, .022, 8), .050, 'gold', m @ T(s * .024, .194, 0)), flat(round_shape(.008, .008, 6), .062, 'ink', m @ T(s * .024, .194, 0))]
        out += [bar(m @ Vector((s * .020, .004, .010)), m @ Vector((s * .022, -.014, .022)), .010, .010, 'gold')]
    out.append(loft([ring(-.012, .003, sides=4), ring(.010, .010, sides=4)], 'goldPale', fold=0, ink=False).at(m @ T(0, .176, .058)))
    return out
perch = T(.318, .842, .030) @ R('y', 14) @ S(1.12)
body.append(loft([ring(.800, .165, .120, 10, cz=-.02), ring(.960, .190, .165, 10, cz=-.05), ring(1.120, .200, .170, 10, cz=-.07)], 'night', fold=0, ink=False))   # the nape, closed under the hood
body += owl(perch)
eyes_ = [flat(round_shape(.014, .014, 8), .056, 'glass', perch @ T(s * .024, .194, 0)) for s in (-1, 1)]
orbs = []                                                             # the eyes that float around the warden
for x, y, z, r in ((-.420, 1.18, .06, .052), (-.330, .86, .24, .036), (.420, .72, .20, .040)):
    m = T(x, y, z); orbs += [loft([ring(-r, r * .3, sides=7), ring(-r * .4, r * .95, sides=7), ring(r * .4, r * .95, sides=7), ring(r, r * .3, sides=7)], 'violetSoft', fold=0, ink=False, tint=lambda l, i, b: linear(0xb79cf0) if (i + l) % 2 else linear(0x9a7fe0)).at(m), flat([(-r * .62, 0), (0, r * .40), (r * .62, 0), (0, -r * .40)], r * .98, 'starlight', m), flat(round_shape(r * .17, r * .30, 6), r * 1.08, 'violetDeep', m)]
person('argos', body, head, deep_sleeve(-1), deep_sleeve(1), leg(-1, 'night', 'violetDeep', 'gold', tall=False), leg(1, 'night', 'violetDeep', 'gold', tall=False),
       {'body:glow': (None, None, eyes_), 'head:glow': (None, None, glow), 'orbs:glow': ((0, 0, 0), 'body', orbs)})
