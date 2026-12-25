"""A plain cottage for the planet editor. Walls and roof take the colours chosen there."""
from building import *

h = Home().ground(); W, EAVE, TOP, DEEP = 1.42, 2.20, 3.52, 2.84; BACK = FRONT - DEEP
h.gable(W, EAVE, TOP, DEEP, None, colors=(0xffffff, 0xe4e4e4), ridge_='gold', slot='roof')
h.slots['wall'] = [sheet([(-W, .34), (W, .34), (W, EAVE), (0, TOP), (-W, EAVE)], DEEP, 0xffffff, edge=0xffffff, fold=.022, wear=.5).at(T(0, 0, FRONT - DEEP / 2))]
for side in (-1, 1):
    for z in (FRONT - .02, BACK + .02): h.add(box(.17, 1.86, .17, 'wood', fold=.018).at(T(side * W, 1.28, z)))
    h.window(T(side * .95, 1.16, FRONT), .46, .74, sill='wood'); h.window(T(side * W, 1.22, .10) @ R('y', side * 90), .74, .74)
h.add(sheet([(-W - .06, EAVE - .10), (W + .06, EAVE - .10), (W + .06, EAVE + .06), (-W - .06, EAVE + .06)], .10, 'wood', fold=.012).at(T(0, 0, FRONT + .03)))
h.round_window(T(0, 2.76, FRONT), .24, frame='wood').door(T(0, .22, FRONT), 1.0, 1.90, 'leather', leaf_edge='wood').steps()
h.finish('cottage')
