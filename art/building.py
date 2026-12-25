"""What the homes share: windows with folded shutters, flower boxes, doors, courses of cut-card roof, stitched stars."""
from kit import *

FRONT = 1.52
def flip(piece): piece.faces = [list(reversed(f)) for f in piece.faces]; return piece
def hoop(outer, inner, depth, color, n=12, **options):
    """A flat ring that faces the viewer."""
    rows = [[(-math.sin(a) * r, math.cos(a) * r, z) for a in (i / n * math.tau for i in range(n))] for r, z in ((outer * 1.03, .01), (outer, depth), (inner, depth), (inner * .96, .02))]
    return loft(rows, color, caps=(False, False), **{**dict(fold=.006), **options})
def flat(points, z, color, m, depth=.03, edge=None, **options): return sheet(points, depth, color, edge=edge or color, ink=False, **options).at(m @ T(0, 0, z))

def oblong(w, d, y, lift=0, m=6, push=0):
    """A rectangle of 4m points, counter-clockwise from above; corners can rise and reach out like old tiled eaves."""
    out = []
    for side in range(4):
        for i in range(m):
            u = i / m * 2 - 1; c = abs(u) ** 3; k = 1 + push * c; x, z = ((u * w, d), (w, -u * d), (-u * w, -d), (-w, u * d))[side]; out.append((x * k, y + lift * c, z * k))
    return out
def crystal(m, long, wide, dark='crystal', light='crystalLight'):
    return loft([ring(0, wide * .6, sides=6), ring(long * .30, wide, sides=6), ring(long * .72, wide * .72, sides=6), ring(long, .004, sides=6)], dark, fold=0, ink=False, tint=lambda l, i, b: linear(light if (i + l) % 2 else dark)).at(m)
class Home:
    def __init__(self): self.paper, self.glass, self.snow, self.glow, self.sign, self.slots = [], [], [], [], [], {}
    def add(self, *pieces): self.paper += pieces; return self
    def ground(self, w=3.6, d=3.24, stone='stone', trim='card', cut=.42):
        """The stone sheet a home stands on. The browser fills the gap down to the curved ground."""
        def edge(k, y): x, z = w / 2 - k, d / 2 - k; return [(-x + cut, y, z), (x - cut, y, z), (x, y, z - cut), (x, y, -z + cut), (x - cut, y, -z), (-x + cut, y, -z), (-x, y, -z + cut), (-x, y, z - cut)]
        return self.add(loft([edge(0, .10), edge(.02, .30), edge(.10, .36)], stone, fold=.02))
    def window(self, m, w, h, frame='card', shutter=None, sill=None, blooms=('coral', 'goldPale', 'card'), bars=(1, 1), arch=False):
        top = [(w / 2, h)] if not arch else [(w / 2, h), (w * .36, h + w * .30), (0, h + w * .42), (-w * .36, h + w * .30)]
        shape = [(-w / 2, 0), (w / 2, 0)] + top + ([(-w / 2, h)])
        self.glass.append(sheet(shape, .04, 'glass', edge='glass', ink=False).at(m @ T(0, 0, .035)))
        cx, cy = 0, (h + (w * .2 if arch else 0)) / 2; grow = lambda k: [(cx + (x - cx) * (1 + k / w), cy + (y - cy) * (1 + k / h)) for x, y in shape]
        outer, inner = grow(.20), grow(.03); n = len(shape)
        rows = [[(x, y, z) for x, y in ring_] for ring_, z in ((outer, .0), (outer, .10), (inner, .10), (inner, .03))]
        self.add(loft([list(reversed(r)) for r in rows], frame, caps=(False, False), fold=.007).at(m))
        for i in range(bars[0]): self.add(box(.035, h * .98, .05, frame, fold=0, ink=False).at(m @ T(w * ((i + 1) / (bars[0] + 1) - .5), h / 2, .065)))
        for i in range(bars[1]): self.add(box(w * .98, .035, .05, frame, fold=0, ink=False).at(m @ T(0, h * (i + 1) / (bars[1] + 1) + .03, .065)))
        if shutter:
            for x in (-1, 1): self.add(loft([[(-.13, y, .03), (0, y, .080), (.13, y, .03), (0, y, 0)] for y in (-.05, h + .05)], shutter, fold=.008).at(m @ T(x * (w / 2 + .23), 0, .01)))
        if sill:
            self.add(box(w + .22, .17, .22, sill, fold=.008).at(m @ T(0, -.17, .13)))
            for i in range(4):
                x = (i - 1.5) * w * .27
                self.add(loft([ring(0, .075, sides=5), ring(.10 + (i % 2) * .04, .045, sides=5)], 'leaf', fold=0, ink=False).at(m @ T(x, -.10, .15)))
                self.add(flat(star(5, .085, .040, i * 20), 0, blooms[i % len(blooms)], m @ T(x, .02 + (i % 2) * .05, .23) @ R('x', -28)))
        return self
    def round_window(self, m, r, frame='gold', cross='card', rays=4):
        self.glass.append(sheet(round_shape(r, r, 12), .04, 'glass', edge='glass', ink=False).at(m @ T(0, 0, .035)))
        self.add(hoop(r * 1.36, r * .97, .10, frame).at(m))
        if cross: self.add(flat(star(rays, r * .98, r * .20), .06, cross, m))
        return self
    def door(self, m, w, h, leaf, frame='card', jamb='wood', badge=None, two=True, handle='gold', leaf_edge=None):
        arch = lambda k: [(-w / 2 * k, 0), (w / 2 * k, 0), (w / 2 * k, h * .75 * k), (w * .40 * k, h * .89 * k), (w * .20 * k, h * .975 * k), (0, h * k), (-w * .20 * k, h * .975 * k), (-w * .40 * k, h * .89 * k), (-w / 2 * k, h * .75 * k)]
        self.add(sheet([(x * 1.1, y) for x, y in arch(1.10)], .09, frame, fold=.012).at(m @ T(0, 0, .045)), sheet(arch(1.0), .10, jamb, fold=.008).at(m @ T(0, 0, .075)))
        half = [(.03, .06), (w * .44, .06), (w * .44, h * .74), (w * .34, h * .87), (w * .17, h * .94), (.03, h * .955)]
        if two:
            for s in (-1, 1): self.add(sheet([(s * x, y) for x, y in half], .07, leaf, edge=leaf_edge or leaf, fold=.012).at(m @ T(0, 0, .115)))
        else: self.add(sheet(half + [(-x, y) for x, y in reversed(half[1:])], .07, leaf, edge=leaf_edge or leaf, fold=.012).at(m @ T(0, 0, .115)))
        self.add(loft([ring(-.02, .045, sides=6), ring(.02, .045, sides=6)], handle, fold=0).at(m @ T(w * .14 if two else w * .30, h * .45, .18) @ R('x', 90)))
        if badge: self.add(flat(badge[0], .165, badge[1], m @ T(0, h * .70, 0), depth=.04, edge='goldPale'))
        return self
    def steps(self, w=1.62, tones=('stone', 'card')):
        for i, tone in enumerate(tones): deep = 0 if i else .42; self.add(box(w - i * .26, .13 + deep, .62, tone, fold=.016).at(T(0, .11 + i * .11 - deep / 2, FRONT + .56 - i * .22)))   # the lowest reaches into the round ground
        return self
    def canopy(self, y, w, front, under, depth=.56, post='wood', rise=.36):
        for s in (-1, 1):
            self.add(sheet([(0, rise), (s * w, -.02), (s * w, .07), (0, rise + .10)], depth, under, edge=front, fold=.014).at(T(0, y, FRONT + .30)))
            self.add(bar((s * w * .82, y - .02, FRONT + .50), (s * w * .82, y - .42, FRONT + .06), .07, .07, post, ink=True))
        return self
    def gable(self, w, eave, top, depth, wall, overhang=.30, colors=('navy', 'navySoft'), edge='card', ridge_='gold', board='card', teeth=9, courses=4, mixes=(.10, .75, .35, 1.0), slot=None):
        """A folded roof over a gabled wall. Returns frame(side, along, up, lift) for placing things on the slope."""
        slope = math.atan2(top - eave, w); mid = FRONT - depth / 2; run = math.hypot(w + overhang, (w + overhang) * math.tan(slope)); long = depth + .56
        if wall: self.add(sheet([(-w, .34), (w, .34), (w, eave), (0, top), (-w, eave)], depth, wall, edge=wall, fold=.022, wear=.5).at(T(0, 0, mid)))
        def frame(side, along, up, lift):
            c, s = math.cos(slope), math.sin(slope); u, n = Vector((-side * c, s, 0)), Vector((side * s, c, 0)); e = u.cross(n)
            p = Vector((side * (w + overhang), eave - overhang * math.tan(slope), mid + .04)) + u * up + n * lift + e * along
            return Matrix(((e.x, u.x, n.x, p.x), (e.y, u.y, n.y, p.y), (e.z, u.z, n.z, p.z), (0, 0, 0, 1)))
        pitch, target = run / (courses + .02), self.slots.setdefault(slot, []) if slot else self.paper
        for side in (-1, 1):
            self.add(sheet([(-long / 2 + .06, 0), (long / 2 - .06, 0), (long / 2 - .06, run), (-long / 2 + .06, run)], .07, 'woodDeep', edge='wood').at(frame(side, 0, .06, .02)))
            step = long / teeth
            for k in range(courses):
                points = [(long / 2, min(pitch * 1.5, run - k * pitch + .02)), (-long / 2, min(pitch * 1.5, run - k * pitch + .02))]
                for i in range(teeth): x = -long / 2 + i * step; points += [(x, .15), (x + step * .5, 0)]
                target.append(sheet(points + [(long / 2, .15)], .050, mix(colors[0], colors[1], mixes[k % len(mixes)]), edge=edge).at(frame(side, 0, k * pitch - .04, .150) @ R('x', -5.0)))
            half = long / 2 - .03; torn = [(-half, .02), (-half * .86, -.10), (-half * .68, .03), (-half * .46, -.14), (-half * .26, -.01), (-half * .07, -.12), (half * .15, .04), (half * .37, -.10), (half * .58, .02), (half * .78, -.12), (half, .01), (half, run * .70), (-half, run * .70)]
            self.snow.append(sheet(torn, .10, 'card', edge='card', fold=.01).at(frame(side, 0, run * .30, .24) @ R('x', -1.5)))
        front, rear = mid + long / 2 + .06, mid - long / 2 + .02
        self.add(loft([[(-.13, top + .12, z), (0, top + .30, z), (.13, top + .12, z)] for z in (front + .02, rear - .02)], ridge_, fold=.012))
        self.snow.append(box(.40, .12, long, 'card').at(T(0, top + .34, mid + .04)))
        for z in (front, rear):
            for side in (-1, 1): self.add(bar(Vector((side * (w + overhang + .06), eave - (overhang + .06) * math.tan(slope) + .02, z)), Vector((0, top + .15, z)), .17, .06, board, ink=True))
        frame.run = run; return frame
    def stitch(self, place, spots, links, color='goldPale', thread='silver', big=.15, small=.085):
        for i, (x, y) in enumerate(spots): self.add(flat(star(4, big if i == 0 else small, (big if i == 0 else small) * .30), 0, color, place(x, y, .225), depth=.012))
        for a, b in links:
            (ax, ay), (bx, by) = spots[a], spots[b]; p, q = (place(ax + (bx - ax) * t, ay + (by - ay) * t, .221).translation for t in (.2, .8))
            self.add(bar(p, q, .020, .008, thread, up=place(0, 0, 1).translation - place(0, 0, 0).translation))
        return self
    def finish(self, name, sign_at=None, **options):
        parts = {'home': ((0, 0, 0), None, self.paper), 'home:glass': (None, None, self.glass), 'home:snow': (None, None, self.snow)}
        if self.glow: parts['home:glow'] = (None, None, self.glow)
        for slot, pieces in self.slots.items(): parts['home:' + slot] = (None, None, pieces)
        if self.sign: parts['sign:glow' if options.pop('sign_glows', True) else 'sign'] = (sign_at, None, self.sign)
        parts.update(options.pop('extra', {}))
        finish(name, parts, **{**dict(reach=1.5, longest=.95, outline=.020, strength=.62), **options})
