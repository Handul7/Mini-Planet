"""Ludwig, the scholar of the crescent: ash hair, thin glasses, a loose scarf and a locked book."""
from figure import *

hair = Hair('ash', 'ashLight').cap()
for a, end, w, flick, twist in [(180, 140, .17, .05, 14), (152, 138, .16, .06, 12), (208, 138, .16, .06, 16), (126, 132, .16, .08, 12), (234, 132, .16, .08, 14), (102, 122, .13, .08, 10), (258, 122, .13, .08, 12)]:
    hair.leaf(a, 60, end, w, flick, twist, .258)
for a, end, w, flick, twist in [(165, 112, .20, .06, 22), (196, 112, .20, .06, 20), (138, 108, .19, .09, 20), (224, 108, .19, .09, 24), (110, 106, .18, .10, 14), (252, 106, .18, .10, 22), (82, 106, .14, .07, 8), (278, 106, .14, .07, -8)]:
    hair.leaf(a, 34, end, w, flick, twist, .274, rise=.012)
for a, end, w, flick, twist in [(-66, 94, .15, .04, -8), (-46, 88, .15, .02, 10), (-24, 80, .15, .015, 24), (6, 74, .16, .02, 34), (30, 80, .15, .02, 26), (50, 90, .145, .03, 14), (68, 96, .14, .04, 6)]:   # swept to one side
    hair.leaf(a, 14, end, w, flick, twist, .270)
for a, end, w, flick, twist in [(-80, 70, .19, .07, 26), (74, 70, .19, .08, 24), (-124, 70, .20, .08, 26), (124, 72, .20, .08, 24), (174, 74, .21, .06, 26), (-34, 50, .18, .03, 40), (22, 48, .18, .03, 40)]:
    hair.leaf(a, 4, end, w, flick, twist, .290, rise=.015)
head = face() + eyes(0x7f93a8, 0x46566a, 'ash', brow_tilt=-4) + mouth('smile') + hair.pieces
for side in (-1, 1):                                                 # thin silver spectacles
    m = T(*on_head(side * .076, -.034, .226)); n = 14
    circle = [Vector((math.sin(a) * .058, math.cos(a) * .054, 0)) for a in (i / n * math.tau for i in range(n + 1))]
    head += [bar(m @ a, m @ b, .0075, .007, 'silver') for a, b in zip(circle, circle[1:])]
    head.append(bar(on_head(side * .134, -.026, .224), on_head(side * .236, -.016, .02), .0075, .007, 'silver'))
head.append(bar(on_head(-.020, -.024, .228), on_head(.020, -.024, .228), .0075, .007, 'silver'))

KNEE = [(.225, .285, .245, 22, .08), (.350, .240, .204, 19, .05), (.500, .190, .152, 15, .02), (.640, .184, .140, 13, 0), (.775, .194, .136, 16, 0), (.845, .128, .100, 26, 0)]
coat = Coat('moon', 'moonDeep', KNEE).trim('moonSoft', hem=.018, front=.016)
coat.badge(.5, .560, round_shape(.050, .050, 14), 'silver'); coat.badge(.522, .572, round_shape(.042, .042, 14), 'moon', .013)      # the crescent he keeps watch under
coat.embroider([(.40, .46), (.45, .40), (.55, .40), (.60, .46), (.36, .66), (.64, .66)], [(0, 1), (1, 2), (2, 3)])
coat.embroider([(.10, .40), (.14, .32)], [(0, 1)]); coat.embroider([(.90, .40), (.86, .32)], [(0, 1)])
cape = [(.610, .262, .182, 34, .06), (.720, .232, .160, 26, .02), (.845, .130, .104, 26, 0)]
shoulder = Coat('sand', 'moonDeep', cape).trim('moonDeep', hem=.014, front=0)
shoulder.badge(.86, .66, star(4, .022, .007), 'moonDeep'); shoulder.badge(.14, .66, star(4, .022, .007), 'moonDeep')
body = coat.pieces + shoulder.pieces + torso('moonDeep') + shirt('card') + buttons((.57, .52, .47), 'silver') + belt('leatherDeep')
def wrap(y, r, tall, color, turn=0, sag=.012):                        # one loop of a loose scarf
    angles = [i / 10 * math.tau for i in range(10)]; row = lambda h, k: [Vector((math.sin(a) * r * k, y + h - sag * math.cos(a + turn) * 1.6, math.cos(a) * r * k * .92)) for a in angles]
    return loft([row(-tall * .5, .90), row(-tall * .1, 1.06), row(tall * .35, 1.0), row(tall * .5, .78)], color, caps=(False, False), fold=.004)
body += [wrap(.842, .172, .085, 'moonSoft'), wrap(.900, .150, .075, 'moon', .8)]
body.append(sheet([(-.042, .0), (.036, .0), (.046, -.235), (.020, -.255), (-.004, -.235), (-.030, -.258), (-.050, -.238)], .020, 'moonSoft', edge='card', fold=.003).at(T(.082, .830, .190) @ R('z', 5) @ R('x', 4)))
body.append(sheet([(-.038, .0), (.034, .0), (.040, -.150), (.012, -.168), (-.016, -.152), (-.042, -.166)], .020, 'moon', edge='card', fold=.003).at(T(.052, .835, .206) @ R('z', -8)))
moon = T(-.045, .735, .176)
body += [bar((-.10, .82, .160), (-.045, .765, .176), .006, .005, 'silver'), sheet(crescent(.032, 60, n=8), .010, 'silver', edge='card', ink=False).at(moon)]
pose = holding(-1); palm = pose[3]
book = Matrix.Translation(palm + Vector((.045, .045, .030))) @ R('y', 24) @ R('x', -12) @ R('z', -6)
tome = [box(.190, .240, .050, 'card', fold=0).at(book), box(.205, .256, .014, 'plum', fold=.003).at(book @ T(0, 0, .030)), box(.205, .256, .014, 'plum', fold=.003).at(book @ T(0, 0, -.030)), box(.018, .256, .072, 'violetDeep', fold=.003).at(book @ T(-.100, 0, 0)),
        flat(star(8, .044, .015), .040, 'goldPale', book), flat(round_shape(.058, .058, 14), .036, 'gold', book), flat(round_shape(.050, .050, 14), .038, 'plum', book), sheet([(-.014, -.05), (.014, -.05), (.014, .09), (-.014, .09)], .008, 'coral', ink=False).at(book @ T(.050, .110, .0))]
for x in (-1, 1):
    for y in (-1, 1): tome.append(flat([(0, 0), (-.034 * x, 0), (0, -.034 * y)], .040, 'gold', book @ T(x * .102, y * .127, 0)))
tome.append(box(.040, .044, .090, 'gold', fold=.003).at(book @ T(.098, -.005, 0))); tome.append(flat(round_shape(.007, .010, 6), .050, 'ink', book @ T(.098, -.005, 0)))
person('ludwig', body, head, sleeve(pose, 'moon', 'moonDeep', 'moonSoft') + tome, sleeve(relaxed(1), 'moon', 'moonDeep', 'moonSoft'), leg(-1, 'moonDeep', 'leatherDeep', 'leather'), leg(1, 'moonDeep', 'leatherDeep', 'leather'))
