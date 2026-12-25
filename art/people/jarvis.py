"""Jarvis, the clockwork steward: a calm bronze mask, full-moon lenses, a steel tailcoat and a pocket watch."""
from figure import *

def plate_ring(y, k, n=12, z=1.0): return [on_head(math.sin(a) * .228 * k, y, math.cos(a) * .222 * k * z) for a in (math.radians(15) + i / n * math.tau for i in range(n))]
plates = lambda level, i, b: linear(['bronze', 'bronzeLight', 'bronze'][(i + level) % 3]) * (1.0 if level < 4 else 1.08)
head = [loft([plate_ring(-.225, .36), plate_ring(-.150, .80), plate_ring(-.020, 1.0), plate_ring(.110, .98), plate_ring(.200, .72), plate_ring(.245, .30)], 'bronze', fold=.007, wear=.35, tint=plates)]
head += [loft([ring(-.30, .052, sides=8), ring(-.20, .060, sides=8)], 'bronzeDeep', fold=0).at(T(*H))]
head += [bar(on_head(0, .13, .215), on_head(0, .245, .06), .022, .016, 'bronzeDeep'), loft([ring(.242, .040, sides=8), ring(.268, .030, sides=8)], 'gold', fold=0).at(T(*H))]
head.append(sheet(star(4, .036, .010), .010, 'goldPale', edge='gold', ink=False).at(T(*on_head(0, .155, .207)) @ R('x', -30)))
lens = []
for side in (-1, 1):                                                # the two full moons he sees with
    m = T(*on_head(side * .082, -.012, .200)) @ R('y', side * 14)
    rim = [[(math.sin(-a) * r, math.cos(a) * r, z) for a in (i / 12 * math.tau for i in range(12))] for r, z in ((.074, .0), (.074, .030), (.056, .034), (.054, .016))]
    head.append(loft(rim, 'goldPale', caps=(False, False), fold=.003).at(m))
    lens.append(sheet(round_shape(.056, .056, 12), .012, 0xfff0c2, edge='amber', ink=False).at(m @ T(0, 0, .014)))
    lens.append(sheet(round_shape(.013, .013, 6), .010, 0xffffff, edge='card', ink=False).at(m @ T(-.016, .018, .024)))
    lens.append(sheet(round_shape(.009, .007, 6), .010, 'amber', edge='amber', ink=False).at(m @ T(.014, -.014, .022)))
    ear = T(*on_head(side * .218, -.012, 0)) @ R('z', -side * 90)
    head += [loft([ring(0, .078, sides=10), ring(.030, .078, sides=10), ring(.045, .060, sides=10)], 'bronzeDeep', fold=.004).at(ear), loft([ring(.040, .044, sides=8), ring(.064, .036, sides=8)], 'gold', fold=0).at(ear)]
head.append(bar(on_head(-.030, .0, .232), on_head(.030, .0, .232), .016, .012, 'gold'))
for i in range(4): head.append(flat([(-.004, -.012), (.004, -.012), (.004, .012), (-.004, .012)], 0, 'bronzeDeep', T(*on_head((i - 1.5) * .017, -.128, .186)) @ R('x', 18)))   # a speaking grille, not a smile
for x, y, z in ((-.05, .115, .206), (.05, .115, .206), (-.135, -.12, .135), (.135, -.12, .135)): head.append(flat(round_shape(.007, .007, 6), 0, 'goldPale', T(*on_head(x, y, z)) @ R('y', x * 300)))

TAIL = [(.205, .262, .232, 78, .10), (.330, .232, .196, 66, .06), (.480, .182, .148, 26, .02), (.640, .178, .138, 15, 0), (.775, .192, .134, 16, 0), (.845, .128, .100, 26, 0)]
coat = Coat('steel', 'steelDeep', TAIL).trim('gold')
coat.embroider([(.20, .60), (.26, .52), (.33, .60)], [(0, 1), (1, 2)], 'goldPale'); coat.embroider([(.80, .60), (.74, .52), (.67, .60)], [(0, 1), (1, 2)], 'goldPale')
for i in range(12):                                                 # the hours, round the moon on his back
    a = i / 12 * math.tau; coat.badge(.5 + math.sin(a) * .115, .60 + math.cos(a) * .078, round_shape(.007, .012, 5), 'goldPale')
coat.badge(.5, .60, round_shape(.046, .046, 12), 'amber', .008); coat.badge(.487, .606, round_shape(.034, .034, 12), 'steel', .013)
coat.badge(.44, .330, round_shape(.013, .013, 6), 'gold'); coat.badge(.56, .330, round_shape(.013, .013, 6), 'gold')
body = coat.pieces + torso('sand', 'bronzeDeep') + lapels('steelSoft') + buttons((.60, .545, .49)) + collar('steel', 'steelSoft', 'gold', high=.930, wide=.222)
for i, (w, y) in enumerate(((.048, .815), (.066, .765), (.050, .712))):    # a folded cravat
    body.append(sheet([(-w * .55, .045), (w * .55, .045), (w, -.030), (w * .45, -.020), (0, -.050), (-w * .45, -.020), (-w, -.030)], .016, 'card', edge='ivory', fold=.002).at(T(0, y, .150 - i * .006)))
body += [flat(round_shape(.020, .020, 8), 0, 'gold', T(0, .842, .168)), flat(star(4, .015, .005), .007, 'goldPale', T(0, .842, .168))]
crest = T(-.108, .735, .158) @ R('y', -14)
body += [sheet(round_shape(.036, .036, 12), .012, 'gold', edge='goldPale').at(crest), flat(round_shape(.027, .027, 12), .007, 'card', crest), flat([(-.003, -.004), (.003, -.004), (.003, .022), (-.003, .022)], .013, 'ink', crest), flat([(-.003, -.003), (.017, -.003), (.017, .003), (-.003, .003)], .013, 'ink', crest)]
body += loft([ring(.395, .162, .130, 10), ring(.425, .160, .128, 10)], 'steelDeep', caps=(False, False), fold=0),
pose = raised(); palm = pose[3]
watch = Matrix.Translation(palm + Vector((.004, -.110, .045)))
arm_r = sleeve(pose, 'steel', 'steelSoft', hand='card')
arm_r += [sheet(round_shape(.066, .066, 12), .026, 'gold', edge='bronzeLight', fold=.003).at(watch), flat(round_shape(.053, .053, 12), .012, 'card', watch), loft([ring(.062, .012, sides=6), ring(.086, .010, sides=6)], 'gold', fold=0).at(watch)]
for i in range(12): a = i / 12 * math.tau; arm_r.append(flat([(-.0025, -.005), (.0025, -.005), (.0025, .005), (-.0025, .005)], .018, 'ink', watch @ T(math.sin(a) * .043, math.cos(a) * .043, 0) @ R('z', -math.degrees(a))))
arm_r += [flat([(-.004, -.006), (.004, -.006), (.003, .034), (-.003, .034)], .020, 'navyDeep', watch @ R('z', -8)), flat([(-.004, -.006), (.004, -.006), (.003, .024), (-.003, .024)], .021, 'navyDeep', watch @ R('z', 92))]
chain = [palm + Vector((0, -.035, .030)), palm + Vector((-.05, -.19, .015)), palm + Vector((-.12, -.23, -.02)), Vector((.16, .56, .135))]
arm_r += [bar(a, b, .010, .008, 'goldPale') for a, b in zip(chain, chain[1:])]
person('jarvis', body, head, sleeve(relaxed(), 'steel', 'steelSoft', hand='card'), arm_r, leg(-1, 'steelDeep', 'ink', 'gold', tall=False), leg(1, 'steelDeep', 'ink', 'gold', tall=False),
       {'head:glow': (None, None, lens)})
