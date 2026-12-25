"""Rodi, conductor of the north star: windswept hair, high collar, long coat, raised fork."""
from figure import *

hair = Hair('hair', 'hairLight').cap()
for a, end, w, flick, twist in [(180, 142, .17, .06, 8), (152, 140, .16, .08, -10), (208, 140, .16, .08, 10), (126, 134, .16, .10, -12), (234, 134, .16, .10, 12), (102, 124, .13, .10, -16), (258, 124, .13, .10, 16)]:
    hair.leaf(a, 60, end, w, flick, twist, .258)
for a, end, w, flick, twist in [(165, 112, .19, .10, 16), (196, 114, .19, .10, -14), (138, 108, .18, .13, -14), (224, 108, .18, .13, 16), (110, 104, .17, .14, -18), (252, 104, .17, .14, 18), (84, 104, .14, .10, -8), (276, 104, .14, .10, 8)]:
    hair.leaf(a, 34, end, w, flick, twist, .274, rise=.02)
for a, end, w, flick, twist in [(-64, 92, .15, .05, -12), (-42, 84, .145, .03, -10), (-20, 80, .14, .02, 12), (4, 86, .135, .015, -9), (26, 78, .14, .02, 12), (47, 85, .145, .03, 8), (68, 93, .15, .05, 10)]:
    hair.leaf(a, 14, end, w, flick, twist, .270)
for a, end, w, flick, twist in [(-78, 74, .18, .11, -22), (78, 72, .18, .11, 20), (-120, 72, .19, .12, 20), (122, 74, .19, .12, -18), (170, 76, .20, .10, 22), (-30, 50, .16, .05, -28), (34, 52, .16, .05, 26)]:
    hair.leaf(a, 4, end, w, flick, twist, .290, rise=.03)
hair.leaf(-160, 4, 46, .10, .10, 80, .285, 4, rise=.045)          # the lock that never lies down
head = face() + eyes('navy', 'navyDeep', 'hair', star_color='starlight') + mouth('open') + hair.pieces

coat = Coat('navy', 'slate').trim('gold')
coat.embroider([(.50, .700), (.545, .620), (.525, .540), (.475, .455), (.560, .395), (.535, .300), (.430, .355)], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 3)], sizes={0: .036})   # the Little Dipper
coat.embroider([(.085, .435), (.125, .360), (.070, .290), (.150, .270)], [(0, 1), (1, 2), (1, 3)], sizes={1: .022})
coat.embroider([(.915, .435), (.865, .350), (.930, .300), (.850, .262)], [(0, 1), (1, 2), (1, 3)], sizes={1: .022})
coat.embroider([(.250, .420), (.300, .330), (.720, .400), (.760, .300)], [(0, 1), (2, 3)])
body = coat.pieces + torso('slate') + shirt() + lapels('navySoft') + buttons((.585, .535, .485)) + belt() + collar('navy', 'navySoft', 'gold')
body += [bar((-.118, .800, .112), (.092, .455, .132), .036, .012, 'leather', ink=True), flat([(-.026, -.020), (.026, -.020), (.026, .020), (-.026, .020)], 0, 'gold', T(-.040, .672, .141) @ R('z', -30))]
brooch = T(.132, .752, .163) @ R('y', 14)
body += [sheet(star(8, .046, .017), .012, 'silver', edge='card', fold=.002).at(brooch), flat(star(4, .040, .012), .008, 'goldPale', brooch)]

pose = raised()
person('rodi', body, head, sleeve(relaxed(), 'navy', 'navySoft'), sleeve(pose, 'navy', 'navySoft') + tuning_fork(Matrix.Translation(pose[3]) @ R('z', -13) @ R('x', 10)),
       leg(-1, 'navyDeep', 'leather', 'leatherDeep'), leg(1, 'navyDeep', 'leather', 'leatherDeep'))
