"""Shared places and the things that stand in them: fountain, pavilion, harbour, boats, board, lamps, windmill."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from building import *

def model(name, paper, reach=.8, longest=.6, outline=.012, strength=.62, **more):
    finish(name, {name: ((0, 0, 0), None, paper), **{k.replace('__', ':').replace('main', name): ((0, 0, 0), None, v) if not isinstance(v, tuple) else v for k, v in more.items()}}, reach=reach, longest=longest, outline=outline, strength=strength)
def ground_star(points, r1, r2, y, color, edge=None, h=.02, m=T()): return sheet(star(points, r1, r2), h, color, edge=edge or color, ink=False).at(m @ T(0, y, 0) @ R('x', -90))
def wedges(r0, r1, y, colors, n=16, gap=.10, h=.03):
    out = []
    for i in range(n):
        a, b = (i + gap / 2) / n * math.tau, (i + 1 - gap / 2) / n * math.tau; pts = [(math.sin(a) * r0, math.cos(a) * r0), (math.sin(a) * r1, math.cos(a) * r1), (math.sin(b) * r1, math.cos(b) * r1), (math.sin(b) * r0, math.cos(b) * r0)]
        out.append(sheet(pts, h, colors[i % len(colors)], edge='stoneDeep', ink=False).at(T(0, y, 0) @ R('x', -90)))
    return out

# ---- Middle of the planet's roads: a compass laid in paper stone, scaled in the browser ----
model('plaza', [loft([ring(0, 1.0, sides=24), ring(.05, .985, sides=24)], 'stoneDeep', fold=.006, ink=False), *wedges(.74, .955, .058, ('stone', 'card'), 20), *wedges(.46, .71, .058, ('card', 'stone', 'sand'), 12),
                ground_star(8, .44, .20, .062, 'slate'), ground_star(4, .42, .11, .070, 'goldPale', 'gold')], outline=0, longest=.4)

# ---- The fountain of the mended fork ----
def rim(rows, color, n=12, **o): return loft([ring(y, r, sides=n, turn=15) for y, r in rows], color, **o)
fork = [(-.43, 1.36), (-.27, 1.36), (-.27, .62), (-.19, .50), (.19, .50), (.27, .62), (.27, 1.36), (.43, 1.36), (.43, .54), (.27, .32), (.085, .28), (.085, 0), (-.085, 0), (-.085, .28), (-.27, .32), (-.43, .54)]
F = T(0, .66, 0)
seams = [(-.35, .98, .24, 24), (.35, .74, .24, -20), (.23, .42, .27, 52)]
model('beacon', [rim([(0, .80), (.10, .78), (.14, .72)], 'stoneDeep', fold=.010), rim([(.12, .64), (.16, .70), (.34, .76), (.38, .74), (.38, .64), (.27, .60)], 'card', fold=.010, caps=(True, False)), rim([(.255, .605), (.265, .605)], 0x8cc7cf, fold=0, ink=False),
                 *[flat(round_shape(r, r, 14), 0, c, T(0, .272 + i * .003, 0) @ R('x', -90), depth=.004) for i, (r, c) in enumerate(((.50, 0xa9dadb), (.42, 0x7fbecb), (.32, 0xb8e3e0)))],
                 *[ground_star(4, .055, .018, .30, 'goldPale', m=R('y', i * 60 + 30) @ T(0, 0, .69) @ T(0, .09, 0)) for i in range(6)],
                 loft([ring(.24, .26, sides=8), ring(.42, .17, sides=8), ring(.60, .15, sides=8), ring(.68, .20, sides=8)], 'slate', fold=.008), loft([ring(.60, .175, sides=8), ring(.645, .19, sides=8)], 'gold', fold=0),
                 sheet(fork, .15, 'silver', edge=0xb9c2cf, fold=.012).at(F), *[box(.21, .055, .19, 'gold', fold=.004, ink=False).at(F @ T(x, y, 0) @ R('z', a)) for x, y, w, a in seams], *[box(.10, .030, .185, 'goldPale', fold=0, ink=False).at(F @ T(x + .02, y + .07, 0) @ R('z', a + 40)) for x, y, w, a in seams[:2]]], reach=.8)

# ---- Shelters ----
def deck(w, d, color, dark):
    planks = 7; step = w / planks
    return [box(w + .08, .10, d + .08, 'stoneDeep', fold=.012).at(T(0, .07, 0))] + [box(step * .94, .05, d, color if i % 2 else dark, fold=.004, ink=False).at(T((i - (planks - 1) / 2) * step, .145, 0)) for i in range(planks)]
def benches(color, post):
    out = []
    for s in (-1, 1): out += [box(.30, .06, 1.06, color, fold=.006).at(T(s * .80, .50, -.08)), box(.05, .26, 1.06, color, fold=.006).at(T(s * .95, .76, -.08) @ R('z', -s * 8)), *[box(.22, .32, .08, post, fold=0).at(T(s * .80, .32, z)) for z in (-.50, .34)]]
    return out
def pleated(rows, colors, n, at=T(), snow=None, **o): c = [linear(x) for x in colors]; return loft(rows, colors[0], fold=.010, tint=lambda l, i, b: c[(i // o.get('band', 1)) % len(c)] * (.92 + l * .04)).at(at)
posts = [loft([ring(.16, .085, sides=6, cx=x, cz=z), ring(1.64, .060, sides=6, cx=x, cz=z)], 'wood', fold=.006) for x in (-.94, .94) for z in (-.70, .70)] + [loft([ring(.15, .13, sides=6, cx=x, cz=z), ring(.26, .11, sides=6, cx=x, cz=z)], 'stone', fold=.006) for x in (-.94, .94) for z in (-.70, .70)]
hat = lambda r, y, p=.05, n=16: ring(y, r * 1.08, r * .92, n, 0, pleat=p)
model('pavilion', deck(2.36, 1.94, 'sand', 'ivory') + posts + benches('sageDeep', 'wood') + [
    pleated([hat(1.52, 1.58, .07), hat(1.46, 1.68, .07), hat(.96, 1.98), hat(.52, 2.30)], ('sage', 'card'), 16), pleated([hat(.68, 2.24, .07), hat(.62, 2.32, .07), hat(.26, 2.56), hat(.02, 2.78, 0)], ('sageDeep', 'sageSoft'), 16),
    loft([ring(2.72, .07, sides=6), ring(2.82, .10, sides=6), ring(2.94, .03, sides=6)], 'gold', fold=0), loft([ring(.17, .10, sides=7), ring(.56, .06, sides=7)], 'wood', fold=.005).at(T(0, 0, -.22)), loft([ring(.56, .32, sides=9, cz=-.22), ring(.62, .32, sides=9, cz=-.22)], 'card', fold=.006),
    sheet([(-.13, 0), (0, .03), (.13, 0), (.13, .15), (0, .18), (-.13, .15)], .03, 'card', edge='plum').at(T(.02, .645, -.13) @ R('x', -80)), loft([ring(.62, .035, sides=6, cx=-.16, cz=-.30), ring(.70, .045, sides=6, cx=-.16, cz=-.30)], 'coral', fold=0)],
    main__glass=[loft([ring(1.34, .05, sides=8), ring(1.40, .10, sides=8), ring(1.54, .10, sides=8), ring(1.60, .05, sides=8)], 'glass', fold=0, ink=False)], main__snow=[loft([hat(1.10, 1.98), hat(.62, 2.32)], 'card', caps=(False, False), fold=0), loft([hat(.62, 2.40), hat(.26, 2.64), hat(.02, 2.84, 0)], 'card', fold=0)])
def awning(side):
    out = []
    for i in range(7): z = (i - 3) * .335; c = ('steelSoft', 'card')[i % 2]; out += [sheet([(0, 0), (1.44, 0), (1.44, .335), (0, .335)], .05, c, edge=c, fold=.004).at(T(side * .02, 2.16, z + .1675) @ (R('z', 0) if side > 0 else R('y', 180) @ T(0, 0, .335)) @ R('z', -19) @ R('x', -90)), sheet([(-.1675, 0), (.1675, 0), (0, -.16)], .035, c, edge=c, ink=True).at(T(side * 1.375, 1.70, z) @ R('y', side * 90))]
    return out
buoy_ring = lambda m, r=.21: [hoop(r, r * .58, .08, 'card', 12, fold=.004).at(m)] + [sheet([(math.sin(a) * k, math.cos(a) * k) for a, k in ((t - .28, r * .56), (t - .28, r * 1.05), (t, r * 1.09), (t + .28, r * 1.05), (t + .28, r * .56))], .095, 'coral', edge='coral', ink=False).at(m @ T(0, 0, .045)) for t in (0, math.pi / 2, math.pi, -math.pi / 2)]
model('harbor-shelter', deck(2.36, 1.94, 'wood', mix('wood', 'ivory', .35)) + posts + benches('steel', 'wood') + awning(1) + awning(-1) + [bar((0, 2.22, -1.24), (0, 2.22, 1.24), .16, .12, 'steelDeep', up=(0, 1, 0), ink=True), sheet([(-.96, 1.62), (.96, 1.62), (.96, 1.74), (0, 2.12), (-.96, 1.74)], .06, 'ivory', edge='card', fold=.008).at(T(0, 0, .74)), sheet([(-.96, 1.62), (.96, 1.62), (.96, 1.74), (0, 2.12), (-.96, 1.74)], .06, 'ivory', edge='card', fold=.008).at(T(0, 0, -.74)), flat(star(4, .15, .045), .045, 'gold', T(0, 1.83, .74))] + buoy_ring(T(-.94, 1.08, .78)),
    main__glass=[loft([ring(1.42, .04, sides=8), ring(1.48, .09, sides=8), ring(1.60, .09, sides=8), ring(1.66, .04, sides=8)], 'glass', fold=0, ink=False)], main__snow=[sheet([(0, .02), (1.30, .02), (1.30, 2.3), (0, 2.3)], .06, 'card', ink=False).at(T(0, 2.23, 1.15) @ R('z', -19) @ R('x', -90)), sheet([(0, .02), (1.30, .02), (1.30, 2.3), (0, 2.3)], .06, 'card', ink=False).at(T(0, 2.23, -1.15) @ R('y', 180) @ R('z', -19) @ R('x', -90))])

# ---- Harbour ----
def paper_boat(long, wide, high, color, inner, m=T()):
    """The folded boat every child makes: a creased hull that rises at both ends."""
    L, W = long / 2, wide / 2; keel = [(0, .02, L * .62), (0, .02, -L * .62)]; c = linear(color); i_ = linear(inner)
    v = [(0, high, L), (W, high * .56, 0), (0, high, -L), (-W, high * .56, 0), (0, .0, L * .60), (W * .42, 0, 0), (0, 0, -L * .60), (-W * .42, 0, 0), (0, high * .30, L * .58), (0, high * .30, -L * .58)]
    f = [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3], [7, 6, 5, 4], [0, 1, 8], [8, 1, 9], [9, 1, 2], [2, 3, 9], [9, 3, 8], [8, 3, 0]]
    return Piece(v, f, [c * 1.04, c * .96, c * 1.0, c * .92, c * .7] + [i_ * k for k in (.96, .84, .98, .90, .78, 1.0)], fold=.008).at(m)
boat = [bar((0, .20, .16), (0, 1.36, .16), .035, .035, 'wood', ink=True), sheet([(.0, .0), (.62, .05), (.0, .96)], .025, 'card', edge='ivory', fold=.004).at(T(.02, .38, .16) @ R('y', 70)), sheet([(0, 0), (-.34, .04), (0, .66)], .025, 'ivory', edge='card', fold=.004).at(T(-.02, .42, .18) @ R('y', 70)), sheet(star(5, .10, .042), .012, 'gold', edge='gold', ink=False).at(T(.09, .70, .02) @ R('y', 70)),
        box(.50, .05, .15, 'wood', fold=.004).at(T(0, .30, -.22)), box(.42, .05, .13, 'wood', fold=.004).at(T(0, .33, .42)), loft([ring(.12, .10, sides=7, cz=-.46), ring(.28, .12, sides=7, cz=-.46)], 'strawDeep', fold=.004), *[sheet([(-.09, 0), (0, .035), (.07, 0), (.12, .035), (.12, -.035), (.07, 0), (0, -.035)], .03, c, edge=c, ink=False).at(T(x, .31, -.46 + z) @ R('z', 70 + x * 200) @ R('y', 40)) for x, z, c in ((-.03, .02, 'steelSoft'), (.03, -.02, 'silver'), (0, .04, 'coral'))]]
rim_line = [(0, .47, .87), (.36, .27, 0), (0, .47, -.87), (-.36, .27, 0), (0, .47, .87)]
model('fishing-boat', boat + [bar(a, b, .05, .05, 'card', up=(0, 1, 0), ink=True) for a, b in zip(rim_line, rim_line[1:])], main__tint=[paper_boat(1.72, .72, .47, 0xffffff, 0xe2dccb)], pennant=((.02, 1.30, .16), None, [sheet([(0, 0), (.30, -.07), (0, -.15)], .012, 'coral', edge='coral', ink=False).at(T(.02, 1.33, .16))]), outline=.010)
model('buoy', [loft([ring(-.06, .06, sides=8), ring(.04, .15, sides=8), ring(.12, .16, sides=8)], 'coral', fold=.004), loft([ring(.12, .163, sides=8), ring(.19, .150, sides=8)], 'card', caps=(False, False), fold=0), loft([ring(.19, .147, sides=8), ring(.28, .08, sides=8), ring(.32, .03, sides=8)], 'coral', fold=.004), bar((0, .30, 0), (0, .44, 0), .02, .02, 'steelDeep', ink=True), sheet([(0, 0), (.15, -.05), (0, -.10)], .012, 'goldPale', edge='gold', ink=False).at(T(.01, .44, 0))], outline=.008, reach=.3)
legs = [bar((math.sin(a) * .22, .20, math.cos(a) * .22), (math.sin(a) * .09, .98, math.cos(a) * .09), .040, .040, 'steelDeep', ink=True) for a in (i / 4 * math.tau + .785 for i in range(4))]
model('channel-beacon', [loft([ring(-.02, .28, sides=10), ring(.08, .40, sides=10), ring(.18, .38, sides=10)], 'steelDeep', fold=.006), *legs, loft([ring(.96, .19, sides=8), ring(1.02, .20, sides=8)], 'card', fold=.004), loft([ring(1.30, .20, sides=12, pleat=.08), ring(1.42, .10, sides=12, pleat=.08), ring(1.52, .01, sides=12)], 'steelSoft', fold=.004), *[bar((math.sin(a) * .115, 1.0, math.cos(a) * .115), (math.sin(a) * .115, 1.32, math.cos(a) * .115), .018, .018, 'steelDeep') for a in (i / 4 * math.tau for i in range(4))]],
      main__tint=[loft([ring(.16, .34, sides=10), ring(.26, .26, sides=10)], 0xffffff, fold=.006), sheet(star(4, .16, .05), .04, 0xffffff, edge=0xffffff, ink=False).at(T(0, .66, .17))], main__glass=[loft([ring(1.03, .095, sides=8), ring(1.31, .095, sides=8)], 'glass', fold=0, ink=False)], outline=.010, reach=.4)
model('ferry', [paper_boat(2.30, .98, .60, 'steelDeep', 'ivory'), *[bar(a, b, .055, .055, 'card', up=(0, 1, 0), ink=True) for a, b in zip(((0, .60, 1.16), (.49, .335, 0), (0, .60, -1.16), (-.49, .335, 0)), ((.49, .335, 0), (0, .60, -1.16), (-.49, .335, 0), (0, .60, 1.16)))], loft([[(-.24, .34, .36), (.24, .34, .36), (.27, .34, -.12), (-.27, .34, -.12)], [(-.25, .82, .33), (.25, .82, .33), (.27, .82, -.10), (-.27, .82, -.10)]], 'card', fold=.008), loft([[(-.32, .82, .42), (.32, .82, .42), (.33, .82, -.17), (-.33, .82, -.17)], [(-.30, .88, .40), (.30, .88, .40), (.31, .88, -.15), (-.31, .88, -.15)]], 'steelSoft', fold=.006),
      loft([ring(.84, .10, sides=8, cx=.12, cz=.06), ring(1.14, .085, sides=8, cx=.12, cz=.06)], 'coral', fold=.004), loft([ring(1.06, .092, sides=8, cx=.12, cz=.06), ring(1.16, .088, sides=8, cx=.12, cz=.06)], 'steelDeep', fold=0), box(.23, .26, .30, 'goldPale', fold=.006).at(T(.125, .48, -.36)), bar((.125, .615, -.51), (.125, .615, -.21), .05, .012, 'coral', up=(0, 1, 0))],
      main__glass=[flat([(-.18, .56), (.18, .56), (.18, .74), (-.18, .74)], 0, 'glass', T(0, 0, .345))] + [flat(round_shape(.07, .07, 8), 0, 'glass', T(s * .262, .64, z) @ R('y', s * 90)) for s in (-1, 1) for z in (0, .20)], main__tint=[box(.22, .22, .28, 0xffffff, fold=.006).at(T(-.125, .46, -.36))], outline=.011)
model('mooring', [p for x in (-.52, .52) for p in (loft([ring(-.10, .10, sides=7, cx=x), ring(.62, .075, sides=7, cx=x)], 'wood', fold=.005), loft([ring(.60, .10, sides=7, cx=x), ring(.68, .11, sides=7, cx=x), ring(.72, .05, sides=7, cx=x)], 'card', fold=.004), loft([ring(.34, .10, sides=7, cx=x), ring(.40, .10, sides=7, cx=x)], 'gold', fold=0))] + [strip([(-.52, .37, 0), (-.26, .20, .03), (0, .15, .03), (.26, .20, .03), (.52, .37, 0)], .035, .035, ('straw', 'strawDeep'), ink=True), loft([ring(1.02, .16, sides=12, cx=-.52, pleat=.10), ring(1.10, .09, sides=12, cx=-.52, pleat=.08), ring(1.18, .01, sides=12, cx=-.52)], 'steelDeep', fold=.004)],
      main__glass=[loft([ring(.74, .06, sides=8, cx=-.52), ring(.80, .10, sides=8, cx=-.52), ring(.96, .10, sides=8, cx=-.52), ring(1.03, .07, sides=8, cx=-.52)], 'glass', fold=0, ink=False)], outline=.010, reach=.4)

# ---- Along the road ----
lamp = [loft([ring(0, .16, sides=6), ring(.07, .15, sides=6)], 'stone', fold=.008), loft([ring(.07, .095, sides=6), ring(.22, .055, sides=6)], 'navy', fold=.006), loft([ring(.20, .038, sides=4), ring(1.70, .028, sides=4)], 'navy', fold=.006), loft([ring(1.14, .048, sides=6), ring(1.18, .048, sides=6)], 'gold', fold=0, ink=False)]
curl = [(0, 1.66), (.05, 1.80), (.17, 1.87), (.29, 1.83), (.34, 1.72)]; X = .34
lamp += [strip([(*p, 0) for p in curl], .045, .035, ('navy', 'navy'), fold=0), sheet(star(4, .085, .024), .02, 'gold', edge='goldPale').at(T(.17, 1.77, 0)), loft([ring(1.56, .165, sides=12, cx=X, pleat=.10), ring(1.62, .115, sides=12, cx=X, pleat=.08), ring(1.72, .022, sides=12, cx=X)], 'navySoft', fold=.005), loft([ring(1.27, .060, sides=6, cx=X), ring(1.30, .075, sides=6, cx=X)], 'gold', fold=0), loft([ring(1.18, .010, sides=4, cx=X), ring(1.27, .022, sides=4, cx=X)], 'gold', fold=0, ink=False)]
model('street-lamp', lamp, main__glass=[loft([ring(y, r, sides=12, cx=X, pleat=.10) for y, r in ((1.30, .078), (1.38, .128), (1.48, .128), (1.57, .085))], 'glass', fold=0, ink=False)], outline=.008, reach=.4)
model('notice-board', [p for s in (-1, 1) for p in (loft([ring(-.05, .095, sides=6, cx=s * 1.04), ring(2.06, .070, sides=6, cx=s * 1.04)], 'wood', fold=.008), loft([ring(0, .16, sides=6, cx=s * 1.04), ring(.14, .13, sides=6, cx=s * 1.04)], 'stone', fold=.006), sheet([(0, .52), (s * 1.42, -.02), (s * 1.42, .06), (0, .62)], .52, 'card', edge='navySoft', fold=.012).at(T(0, 1.98, .02)))] + [
      box(1.98, .10, .12, 'wood', fold=.008).at(T(0, .70, .02)), box(1.98, .10, .12, 'wood', fold=.008).at(T(0, 1.96, .02)), box(1.94, 1.20, .06, 'woodDeep', fold=.006).at(T(0, 1.33, .02)), sheet([(-.93, -.585), (.93, -.585), (.93, .585), (-.93, .585)], .04, 'card', edge='ivory', fold=.005).at(T(0, 1.33, .072)), sheet(star(8, .16, .06), .05, 'gold', edge='goldPale').at(T(0, 2.30, .31)),
      *[loft([ring(0, .026, sides=6), ring(.022, .016, sides=6)], c, fold=0, ink=False).at(T(x, y, .125) @ R('x', 90)) for x, y, c in ((-.86, 1.86, 'coral'), (.86, 1.86, 'gold'), (-.86, .80, 'gold'), (.86, .80, 'coral'))]], outline=.012)
P = 1.95                                                              # the wind lookout: a great paper pinwheel
def pinwheel(r, n, tones, m):
    out = []
    for i in range(n):
        a, b = i / n * math.tau, (i + .72) / n * math.tau; d, e = Vector((math.sin(a), math.cos(a), 0)), Vector((math.sin(b), math.cos(b), 0)); c, l = linear(tones[i % len(tones)]), linear('card')
        out.append(Piece([Vector((0, 0, .02)), d * r, d * r * .62 + e * r * .52 + Vector((0, 0, .05)), e * r * .30 + Vector((0, 0, r * .24))], [[0, 3, 1], [1, 3, 2], [0, 2, 3], [0, 1, 2]], [c, l * .96, c * .78, c * .72], fold=.004).at(m))
    return out + [loft([ring(0, r * .13, sides=8), ring(r * .10, r * .08, sides=8)], 'gold', fold=0).at(m @ T(0, 0, r * .20) @ R('x', 90))]
model('wind-lookout', [loft([ring(0, .78, sides=8), ring(.12, .74, sides=8), ring(.20, .64, sides=8)], 'stone', fold=.012), *[p for i in range(8) for p in [ground_star(4, .06, .02, .165, 'gold', m=R('y', i * 45) @ T(0, 0, .69))]], ground_star(8, .50, .20, .205, 'steelSoft'), loft([ring(.20, .13, sides=6), ring(.34, .085, sides=6), ring(P + .10, .050, sides=6)], 'wood', fold=.008), loft([ring(P - .10, .09, sides=6), ring(P + .10, .09, sides=6)], 'gold', fold=.004), sheet([(-.10, 0), (.24, .10), (.62, 0), (.24, -.10)], .03, 'coral', edge='card').at(T(0, .92, 0) @ R('y', 30))],
      sails=((0, P, .12), None, pinwheel(.86, 6, ('coral', 'goldPale', 'steelSoft'), T(0, P, .12))), outline=.012)

# ---- The windmill on the meadow; the sails turn on their own joint ----
mill = lambda y, r, n=10: ring(y, r, sides=n, turn=18)
arms = []
for i in range(4):
    m = R('z', i * 90 + 23); arms += [bar(m @ Vector((0, .04, 0)), m @ Vector((0, 1.02, 0)), .05, .04, 'wood', ink=True), sheet([(.03, .22), (.27, .26), (.27, .98), (.03, 1.0)], .022, 'card', edge='ivory', fold=.003).at(m), *[bar(m @ Vector((.03, y, .018)), m @ Vector((.27, y, .018)), .016, .010, 'strawDeep') for y in (.40, .60, .80)]]
finish('windmill', {'windmill': ((0, 0, 0), None, [loft([mill(0, .68), mill(.10, .64)], 'stone', fold=.010), loft([mill(.08, .56), mill(.70, .46), mill(1.22, .39)], 'ivory', fold=.012, wear=.5), loft([mill(1.18, .44), mill(1.28, .45)], 'gold', fold=.006), loft([ring(1.26, .56, sides=20, turn=9, pleat=.07), ring(1.40, .46, sides=20, turn=9, pleat=.07), ring(1.74, .20, sides=20, turn=9, pleat=.05), ring(1.96, .02, sides=20)], 'coral', fold=.006, tint=lambda l, i, b: linear(['coral', 0xc9674f][i % 2])),
        sheet([(-.17, .10), (.17, .10), (.17, .50), (0, .62), (-.17, .50)], .10, 'card', edge='card', fold=.006).at(T(0, 0, .52)), sheet([(-.12, .11), (.12, .11), (.12, .47), (0, .56), (-.12, .47)], .10, 'leather', edge='wood', fold=.006).at(T(0, 0, .55)), loft([ring(0, .055, sides=6), ring(.36, .05, sides=6)], 'leather', fold=0).at(T(0, 1.30, .28) @ R('x', 90))]),
    'windmill:glass': (None, None, [flat(round_shape(.10, .10, 8), 0, 'glass', T(0, .92, .435)), *[flat(round_shape(.09, .09, 8), 0, 'glass', R('y', a) @ T(0, .86, .435)) for a in (110, -110)]]), 'windmill:snow': (None, None, [loft([mill(1.46, .46), mill(1.80, .20), mill(2.02, .02)], 'card', fold=0)]),
    'sails': ((0, 1.30, .66), None, [p.at(T(0, 1.30, .66)) for p in arms] + [loft([ring(-.03, .10, sides=8), ring(.05, .06, sides=8)], 'gold', fold=0).at(T(0, 1.30, .68) @ R('x', 90))])}, reach=.7, longest=.5, outline=.012, strength=.62)
