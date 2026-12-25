"""Yul, who mends broken sound: raven hair tied low, a crystal at the ear, a deep teal robe with golden seams."""
from figure import *

hair = Hair('raven', 'ravenLight', low=-.20).cap()
for a, end, w, flick, twist in [(180, 124, .20, .00, 0), (154, 124, .19, .00, 12), (206, 124, .19, .00, -12), (128, 122, .18, .00, 14), (232, 122, .18, .00, -14), (104, 118, .16, .01, 12), (256, 118, .16, .01, -12)]:
    hair.leaf(a, 6, end, w * 1.15, flick, twist, .272)
for a, end, w, flick, twist in [(-70, 116, .10, .02, 6), (-54, 92, .15, .03, -18), (-30, 74, .16, .025, -26), (34, 76, .17, .03, 26), (56, 94, .15, .03, 16), (72, 116, .10, .02, -6), (12, 60, .13, .02, 40)]:   # parted, falling to either side
    hair.leaf(a, 8, end, w, flick, twist, .272)
for side in (-1, 1): hair.along([Vector(on_head(side * .200, .03, .150)), Vector(on_head(side * .242, -.09, .150)), Vector(on_head(side * .236, -.21, .150)), Vector(on_head(side * .205, -.30, .165))], .050, thick=.018)
tail = [Vector(on_head(0, -.13, -.205)), Vector(on_head(.02, -.22, -.250)), Vector(on_head(.03, -.36, -.262)), Vector(on_head(.02, -.50, -.255)), Vector(on_head(-.01, -.64, -.235)), Vector(on_head(-.03, -.76, -.205))]
for dx, w in ((-.045, .085), (.045, .085), (0, .110)): hair.along([p + Vector((dx * (1 if i else .4), -.012 * abs(dx) * 20 * (i / 5), .012 if dx else -.006)) for i, p in enumerate(tail)], w, thick=.034)
head = face() + eyes('ravenLight', 'raven', 'raven', brow_tilt=2) + mouth('smile') + hair.pieces
clasp = Matrix.Translation(Vector(on_head(.012, -.185, -.238))) @ R('x', 14)
head += [loft([ring(-.022, .052, sides=8), ring(.022, .052, sides=8)], 'gold', fold=.003).at(clasp)]
gem = []
for i, (a, long, wide) in enumerate(((8, .185, .052), (38, .150, .044), (-18, .115, .038), (64, .100, .034))):     # the crystal that rings when something is out of tune
    m = T(*on_head(.238, .000, .050)) @ R('y', 28) @ R('z', -a - 6); gem.append(loft([ring(0, wide * .25, wide * .14, 6), ring(long * .45, wide * .5, wide * .26, 6), ring(long, .001, .001, 6)], 'crystal', fold=0, tint=lambda l, k, b: linear('crystalLight') if k % 2 else linear('crystal')).at(m))
head.append(loft([ring(-.010, .026, sides=6), ring(.012, .022, sides=6)], 'gold', fold=0).at(T(*on_head(.240, -.020, .030)) @ R('z', -90)))
for y, z in ((-.045, .055), (-.055, .020)): head.append(loft([ring(-.010, .004, sides=5), ring(0, .012, sides=5), ring(.010, .004, sides=5)], 'card', fold=0, ink=False).at(T(*on_head(.246, y, z))))

ROBE = [(.150, .292, .250, 10, .09), (.330, .244, .204, 8, .05), (.500, .186, .150, 5, .01), (.640, .180, .138, 4, 0), (.775, .192, .134, 14, 0), (.845, .128, .100, 26, 0)]
robe = Coat('teal', 'tealDeep', ROBE).trim('gold', hem=.018, front=.016)
robe.embroider([(.44, .30), (.40, .40), (.46, .50), (.53, .44), (.60, .52), (.57, .34)], [(0, 1), (1, 2), (2, 3), (3, 4), (3, 5)], 'goldPale')          # golden mends across the cloth
robe.embroider([(.12, .36), (.18, .28), (.10, .24)], [(0, 1), (1, 2)], 'goldPale'); robe.embroider([(.88, .36), (.82, .28), (.90, .24)], [(0, 1), (1, 2)], 'goldPale')
for r in (.030, .050, .070):                                          # rings of a struck note
    turn = [(.5 + math.sin(i / 14 * math.tau) * r * 1.35, .690 + math.cos(i / 14 * math.tau) * r) for i in range(15)]; robe.pieces += [bar(robe.at(*a, .008), robe.at(*b, .008), .005, .004, 'crystal', up=outward(robe.at(*a))) for a, b in zip(turn, turn[1:])]
body = robe.pieces + torso('ivory')
for s, z, tone in ((1, .140, 'card'), (-1, .150, 'card')):               # the collar crosses over the chest
    body.append(sheet([(s * .096, .868), (s * .050, .876), (-s * .064, .610), (-s * .020, .585)], .014, tone, edge='tealSoft', fold=.003).at(T(0, 0, z)))
    body.append(sheet([(s * .142, .850), (s * .098, .868), (-s * .018, .586), (s * .034, .572)], .012, 'tealSoft', edge='gold', fold=.003).at(T(0, 0, z - .004)))
body += [loft([ring(.520, .188, .153, 10), ring(.590, .184, .147, 10)], 'leatherDeep', caps=(False, False), fold=0), loft([ring(.540, .192, .157, 10), ring(.570, .191, .155, 10)], 'gold', caps=(False, False), fold=0, ink=False)]
for x, long in ((-.018, .15), (.018, .19)): body.append(sheet([(x - .013, .545), (x + .013, .545), (x + .018, .545 - long), (x - .016, .550 - long)], .010, 'gold', edge='goldPale', fold=0).at(T(.045, 0, .162)))
body += tuning_fork(T(0, .700, .182) @ R('z', 180) @ T(0, -.10, 0), 'gold', 'goldPale', 'crystal', .42) + [bar((s * .085, .870, .115), (s * .010, .760, .172), .006, .005, 'gold') for s in (-1, 1)]
def robe_sleeve(pose):                                                # broad sleeves with a pale lining
    shoulder, elbow, wrist, palm = pose; d = (wrist - elbow).normalized()
    return [tube([shoulder + Vector((0, .045, 0)), shoulder, elbow, wrist + d * .02], [.030, .066, .082, .112], 'teal'), tube([wrist + d * .010, wrist + d * .030], [.116, .118], 'gold', fold=0, ink=False), tube([wrist + d * .020, wrist + d * .036], [.100, .088], 'ivory', fold=0, ink=False), tube([wrist + d * .024, palm - d * .012, palm + d * .030, palm + d * .052], [.038, .048, .044, .022], 'skin', sides=6, wear=.12)]
pose = raised(); fork = tuning_fork(Matrix.Translation(pose[3]) @ R('z', -13) @ R('x', 10), 'gold', 'goldPale', 'crystal', .95)
person('yul', body, head, robe_sleeve(relaxed()), robe_sleeve(pose) + fork, leg(-1, 'tealDeep', 'raven', 'tealSoft', tall=False), leg(1, 'tealDeep', 'raven', 'tealSoft', tall=False), {'head:glow': (None, None, gem)})
