"""Jarvis's clock house: a tidy steel roof, a bell tower that keeps the planet's hour, bronze cogs by the door."""
from building import *

h = Home().ground(); W, EAVE, TOP, DEEP = 1.45, 2.32, 3.42, 2.90; BACK = FRONT - DEEP
h.gable(W, EAVE, TOP, DEEP, 'ivory', colors=('steel', 'steelSoft'), ridge_='bronze', teeth=8, courses=4)
skirting = [(-1.34, .36), (1.34, .36), (1.34, .84), (-1.34, .84)]
h.add(sheet(skirting, .06, 'steelDeep', fold=.012).at(T(0, 0, FRONT + .02)))
for side in (-1, 1):
    h.add(sheet(skirting, .06, 'steelDeep', fold=.012).at(T(side * (W + .02), 0, .07) @ R('y', side * 90)))
    for z in (FRONT - .02, BACK + .02): h.add(box(.18, 1.98, .18, 'bronzeDeep', fold=.018).at(T(side * W, 1.34, z)))
h.add(sheet([(-W - .06, EAVE - .10), (W + .06, EAVE - .10), (W + .06, EAVE + .06), (-W - .06, EAVE + .06)], .10, 'bronze', fold=.012).at(T(0, 0, FRONT + .03)))
for x in (-.97, .97): h.window(T(x, 1.12, FRONT), .46, .78, frame='card', shutter='steelSoft', sill='bronzeDeep', blooms=('card', 'goldPale', 'crystalLight'))
for side in (-1, 1): h.window(T(side * W, 1.20, .10) @ R('y', side * 90), .74, .78, frame='card', sill='bronzeDeep', blooms=('card', 'goldPale', 'crystalLight'))
h.window(T(0, 1.20, BACK) @ R('y', 180), .80, .78, shutter='steelSoft')
def cog(m, r, color, teeth=10, hub='goldPale'):
    edge = [(math.sin(a) * q, math.cos(a) * q) for a, q in ((i / (teeth * 4) * math.tau, r if i % 4 < 2 else r * .82) for i in range(teeth * 4))]
    h.add(sheet(edge, .07, color, edge=color, fold=.005).at(m), flat(round_shape(r * .50, r * .50, 10), .05, 'bronzeDeep', m), flat(round_shape(r * .22, r * .22, 8), .08, hub, m))
cog(T(0, 2.92, FRONT + .06), .27, 'bronzeLight'); cog(T(.35, 2.76, FRONT + .05), .17, 'gold', 8); cog(T(-.32, 2.74, FRONT + .05), .14, 'bronze', 8)
h.door(T(0, .22, FRONT), 1.0, 2.05, 'steel', jamb='bronzeDeep', badge=(round_shape(.17, .17, 12), 'card'), leaf_edge='steelSoft').steps().canopy(2.20, .78, 'steelSoft', 'card', post='bronzeDeep', rise=.30)
m = T(0, .22 + 2.05 * .70, FRONT + .20); h.add(flat([(-.012, 0), (.012, 0), (.012, .12), (-.012, .12)], .0, 'ink', m), flat([(0, -.012), (.09, -.012), (.09, .012), (0, .012)], .0, 'ink', m))

Z, A = -.10, .78                                                     # the clock tower
sq = lambda k, y: [(-k, y, Z + k), (k, y, Z + k), (k, y, Z - k), (-k, y, Z - k)]
h.add(loft([sq(A, 2.42), sq(A * .97, 4.52)], 'ivory', fold=.022, wear=.5, tint=lambda l, i, b: b))
for sx in (-1, 1):
    for sz in (-1, 1): h.add(box(.15, 2.10, .15, 'bronzeDeep', fold=.014).at(T(sx * A, 3.42, Z + sz * A)))
h.add(loft([sq(A + .06, 4.46), sq(A + .20, 4.58), sq(A + .20, 4.66)], 'bronze', fold=.014))
FACE = T(0, 3.91, Z + A + .02)
for turn in (0, 90, 180, 270):
    m = T(0, 0, Z) @ R('y', turn) @ T(0, 3.91, A + .02)
    h.add(hoop(.60, .50, .12, 'gold', 16).at(m)); h.glass.append(sheet(round_shape(.52, .52, 16), .05, 0xfff3d2, edge='glass', ink=False).at(m @ T(0, 0, .04)))
    for i in range(12): a = i / 12 * math.tau; k = .11 if i % 3 == 0 else .06; h.add(flat([(-.018, -k / 2), (.018, -k / 2), (.018, k / 2), (-.018, k / 2)], .080, 'steelDeep', m @ T(math.sin(a) * .41, math.cos(a) * .41, 0) @ R('z', -math.degrees(a)), depth=.02))
steel = lambda l, i, b: linear(['steel', 'steelSoft'][(i + l) % 2])
def cap(k, y, dip=0): p = sq(k, y); out = []; [out.extend((p[i], tuple((p[i][j] + p[(i + 1) % 4][j]) / 2 - (dip if j == 1 else 0) for j in range(3)))) for i in range(4)]; return out
h.add(loft([cap(A + .30, 4.64, .03), cap(A * .84, 4.96, .02), cap(A * .46, 5.36), cap(.07, 5.72)], 'steel', fold=.012, tint=steel))
h.snow += [loft([cap(A * .80, 5.08), cap(A * .44, 5.44), cap(.06, 5.80)], 'card', fold=.008)]
h.add(loft([ring(5.68, .09, sides=6, cz=Z), ring(5.78, .13, sides=6, cz=Z), ring(5.90, .05, sides=6, cz=Z)], 'gold', fold=0)); h.add(sheet(star(4, .20, .05), .05, 'goldPale', edge='gold').at(T(0, 6.06, Z)))
hand = lambda points, z: [sheet(points, .03, 'ink', edge='steelDeep', ink=False).at(FACE @ T(0, 0, z))]
FACE_AT = tuple(FACE.translation)                                      # both hands point to twelve; the browser sets the hour on all four faces
h.finish('home-jarvis', extra={'hour': (FACE_AT, None, hand([(-.034, -.07), (.034, -.07), (.040, .16), (0, .27), (-.040, .16)], .10)), 'minute': (FACE_AT, None, hand([(-.024, -.09), (.024, -.09), (.030, .22), (0, .41), (-.030, .22)], .13) + [sheet(round_shape(.055, .055, 8), .05, 'gold', edge='goldPale', ink=False).at(FACE @ T(0, 0, .15))])})
