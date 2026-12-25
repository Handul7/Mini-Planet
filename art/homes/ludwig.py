"""Ludwig's study: the roof is a book left open face down, a crescent keeps the page, the steps are three old volumes."""
from building import *

h = Home().ground(); W, EAVE, TOP, DEEP = 1.42, 2.26, 3.80, 2.80; BACK = FRONT - DEEP; mid = FRONT - DEEP / 2
h.add(sheet([(-W, .34), (W, .34), (W, EAVE), (0, TOP), (-W, EAVE)], DEEP, 'ivory', edge='ivory', fold=.022, wear=.5).at(T(0, 0, mid)))
slope, over = math.atan2(TOP - EAVE, W), .36; run = (W + over) / math.cos(slope); long = DEEP + .60
def on(side, along, up, lift):
    c, s = math.cos(slope), math.sin(slope); u, n = Vector((-side * c, s, 0)), Vector((side * s, c, 0)); e = u.cross(n)
    p = Vector((side * (W + over), EAVE - over * math.tan(slope), mid + .04)) + u * up + n * lift + e * along
    return Matrix(((e.x, u.x, n.x, p.x), (e.y, u.y, n.y, p.y), (e.z, u.z, n.z, p.z), (0, 0, 0, 1)))
leaf = lambda k, r=0: [(-long / 2 + k, k * .6), (long / 2 - k, k * .6), (long / 2 - k, run + r), (-long / 2 + k, run + r)]
for side in (-1, 1):
    for i in range(4): h.add(sheet(leaf(.10 + (i % 2) * .03), .058, ['card', 'ivory'][i % 2], edge=['ivory', 'sand'][i % 2], fold=.004, ink=i == 0).at(on(side, 0, 0, .06 + i * .060)))    # pages
    h.add(sheet(leaf(0, .06), .070, 'plum', edge='plumLight', fold=.014).at(on(side, 0, -.02, .345)))
    top = lambda a, u, z=.385: on(side, a, u, z); rim = [(-long / 2 + .20, .18), (long / 2 - .20, .18), (long / 2 - .20, run - .22), (-long / 2 + .20, run - .22)]
    for a, b in zip(rim, rim[1:] + rim[:1]): h.add(bar(top(*a).translation, top(*b).translation, .045, .020, 'gold', up=top(0, 0).to_3x3() @ Vector((0, 0, 1))))
    for sx in (-1, 1): h.add(sheet([(0, 0), (-sx * .46, 0), (-sx * .30, .16), (-sx * .16, .30), (0, .46)], .030, 'gold', edge='goldPale', fold=.004).at(on(side, sx * (long / 2 + .01), -.03, .395)))
    emblem = top(0, run * .50); h.add(flat(crescent(.44, 62), .004, 'silver', emblem, depth=.022))
    for x, u, s in ((.16, .10, .15), (.62, .28, .08), (-.72, -.18, .09), (.74, -.26, .07), (-.66, .30, .06)): h.add(flat(star(4, s, s * .30), .004, 'goldPale', top(x, run * .50 + u), depth=.018))
    h.snow.append(sheet([(-long * .47, run * .42), (-long * .34, run * .34), (-long * .15, run * .44), (long * .06, run * .32), (long * .24, run * .43), (long * .40, run * .35), (long * .47, run * .45), (long * .47, run), (-long * .47, run)], .10, 'card', fold=.01).at(on(side, 0, 0, .43)))
spine = [(-.30, TOP + .30), (-.16, TOP + .56), (0, TOP + .63), (.16, TOP + .56), (.30, TOP + .30), (0, TOP + .16)]
h.add(sheet(spine, long + .06, 'violetDeep', edge='violetDeep', fold=.014).at(T(0, 0, mid + .04)))
for z in (-1.1, -.55, 0, .55, 1.1): h.add(sheet([(x * 1.10, TOP + .30 + (y - TOP - .30) * 1.14) for x, y in spine], .10, 'gold', edge='goldPale', fold=0).at(T(0, 0, mid + .04 + z)))
h.snow.append(box(.50, .12, long * .94, 'card').at(T(0, TOP + .70, mid + .04)))
h.add(strip([(.30, TOP + .22, FRONT + .24), (.40, TOP - .16, FRONT + .30), (.34, TOP - .52, FRONT + .30), (.44, TOP - .86, FRONT + .30)], .19, .030, ('coral', 0xc7634c)))      # the bookmark
timber = [(-W - .06, EAVE - .12), (W + .06, EAVE - .12), (W + .06, EAVE + .04), (-W - .06, EAVE + .04)]
h.add(sheet(timber, .10, 'leather', fold=.012).at(T(0, 0, FRONT + .03)))
for side in (-1, 1):
    for z in (FRONT - .02, BACK + .02): h.add(box(.18, 1.94, .18, 'leather', fold=.018).at(T(side * W, 1.31, z)))
    h.window(T(side * W, 1.10, mid) @ R('y', side * 90), .92, .78, frame='leather', shutter='moon', bars=(2, 1))
    books = T(side * .96, .98, FRONT + .13); h.add(box(.76, .07, .24, 'leather', fold=.008).at(books))
    for i, (tall, c) in enumerate(((.24, 'plum'), (.30, 'tealSoft'), (.22, 'coral'), (.28, 'moonDeep'))): h.add(box(.085, tall, .15, c, fold=.004).at(books @ T(-.25 + i * .105, tall / 2 + .035, 0)))
    h.add(loft([ring(.035, .07, sides=6), ring(.14, .055, sides=6)], 'gold', fold=0).at(books @ T(.26, 0, 0)))
    h.window(T(side * .96, 1.34, FRONT), .48, .38, frame='leather', bars=(1, 0), arch=True)
h.window(T(0, 1.10, BACK) @ R('y', 180), .92, .78, frame='leather', shutter='moon')
h.window(T(0, 2.60, FRONT), .54, .42, frame='leather', bars=(1, 1), arch=True)
h.door(T(0, .22, FRONT), .98, 1.98, 'moonDeep', frame='card', jamb='leatherDeep', badge=(star(8, .17, .065), 'gold'), leaf_edge='moonSoft', two=False)
h.add(box(1.56, .44, .60, 'stoneDeep', fold=.012).at(T(0, -.16, FRONT + .56)))
for i, (w, c, dx) in enumerate(((1.66, 'plum', -.03), (1.44, 'tealDeep', .04))):            # steps bound in leather
    y, z = .115 + i * .115, FRONT + .56 - i * .20; h.add(box(w, .115, .62, 'card', fold=.004).at(T(dx, y, z)), box(w + .05, .026, .66, c, fold=.006).at(T(dx, y + .060, z)), box(.07, .115, .66, c, fold=.006).at(T(dx - w / 2 - .01, y, z)))
    for k in (-.18, .18): h.add(box(.080, .12, .05, 'gold', fold=0, ink=False).at(T(dx - w / 2 - .012, y, z + k)))
C = T(0, TOP + 1.10, mid + .04); h.add(loft([ring(TOP + .58, .11, sides=6, cz=mid + .04), ring(TOP + .72, .06, sides=6, cz=mid + .04)], 'gold', fold=0))
h.add(sheet(crescent(.48, 55), .10, 'silver', edge='card', fold=.006).at(C)); SIGN = C @ T(.17, .12, 0)
for t in (0, 90): h.sign.append(sheet(star(4, .20, .055), .04, 'starlight', edge='starlight', ink=False).at(SIGN @ R('y', t)))
h.finish('home-ludwig', tuple(SIGN.translation))
