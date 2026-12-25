"""The body every inhabitant shares: a big head on a short paper body, folded hair, an open coat."""
from kit import *

H = Vector((0, 1.08, 0))                       # centre of the head
HEAD = [28, 64, 102, 140, 170]
def on_head(x, y, z): return (H.x + x, H.y + y, H.z + z)
def around(angle, radius, y): a = math.radians(angle); return on_head(math.sin(a) * radius, y, math.cos(a) * radius)
def head_ring(y, k, grow=1.0, angles=HEAD):
    points = []
    for a in angles + [-a for a in reversed(angles)]:
        r = math.radians(a); points.append(on_head(math.sin(r) * 0.240 * k * grow, y, math.cos(r) * 0.225 * k * grow))
    return points
def flip(piece): piece.faces = [list(reversed(f)) for f in piece.faces]; return piece
def outward(p): return Vector((p.x, 0, p.z))
def flat(points, z, color, m, edge=None, **options): return sheet(points, .010, color, edge=edge or color, ink=False, **options).at(m @ T(0, 0, z))

# ---- Head -------------------------------------------------------------------
def face(skin='skin', ears='round', blush='blush', freckles=None):
    head = [loft([head_ring(-0.205, 0.50), head_ring(-0.135, 0.90), head_ring(0.10, 1.0), head_ring(0.18, 0.80), head_ring(0.225, 0.4)], skin, fold=0.006, wear=0.12)]
    for side in (-1, 1):
        if ears == 'round':
            head.append(loft([ring(0, .030, .042, 6), ring(.035, .034, .046, 6), ring(.075, .018, .026, 6)], skin, fold=0).at(T(*on_head(side * .232, -.075, -.005)) @ R('z', -side * 14)))
        elif ears == 'pointed':
            head.append(loft([ring(0, .026, .046, 6), ring(.045, .030, .050, 6), ring(.105, .016, .030, 6), ring(.185, .003, .005, 6)], skin, fold=0).at(T(*on_head(side * .222, -.080, -.005)) @ R('z', -side * 50) @ R('x', -14)))
        if blush: head.append(flat(round_shape(.024, .012, 6), 0, blush, T(*on_head(side * .100, -.098, .196)) @ R('y', side * 12)))
        if freckles:
            for x, y in ((.080, -.082), (.100, -.076), (.118, -.084)): head.append(flat(round_shape(.0052, .0052, 5), .006, freckles, T(*on_head(side * x, y, .199)) @ R('y', side * 12)))
    head.append(flat([(-.006, -.006), (.007, -.006), (.001, .008)], 0, shade(skin, .86), T(*on_head(0, -.066, .207))))
    return head
def eyes(iris, pupil, brow, star_color=None, lash='ink', closed=False, brow_tilt=0):
    out = []
    for side in (-1, 1):
        m = T(*on_head(side * 0.074, -0.030, 0.206))
        tilt = lambda points: [(x * side, y) for x, y in points]
        if closed:
            out.append(flat(tilt([(-.038, .006), (-.020, -.012), (.006, -.018), (.030, -.008), (.046, .010), (.052, .004), (.032, -.020), (.006, -.031), (-.024, -.023), (-.044, -.002)]), .004, lash, m))
        else:
            out += [sheet(round_shape(.0335, .054, 10, 18), .010, 'card', ink=False).at(m), flat(round_shape(.0270, .047, 10, 18), .003, iris, m @ T(0, -.002, 0)), flat(round_shape(.0160, .030, 8), .005, pupil, m @ T(0, .002, 0))]
            if star_color: out.append(flat(star(4, .017, .005), .007, star_color, m @ T(.007, .014, 0)))
            else: out += [flat(round_shape(.0085, .011, 6), .007, 'card', m @ T(.009, .016, 0)), flat(round_shape(.0045, .006, 5), .007, 'card', m @ T(-.007, -.016, 0))]
            out.append(flat(tilt([(-.036, .034), (-.020, .054), (.012, .058), (.036, .040), (.046, .046), (.030, .066), (-.004, .072), (-.034, .058)]), .006, lash, m @ T(0, -.004, 0)))
        out.append(flat(tilt([(-.032, 0), (.028, .012), (.034, .004), (-.028, -.011)]), .004, brow, m @ T(0, .083, 0) @ R('z', side * brow_tilt)))
    return out
def mouth(kind='open'):
    m = T(*on_head(0, -.108, .207))
    if kind == 'open':
        return [flat([(-.036, .010), (.036, .010), (.026, -.014), (.008, -.026), (-.008, -.026), (-.026, -.014)], 0, 'lip', m), flat([(-.028, .008), (.028, .008), (.024, .001), (-.024, .001)], .004, 'card', m)]
    w = .030 if kind == 'smile' else .022
    return [flat([(-w, .006), (-w * .5, -.004), (w * .5, -.004), (w, .006), (w * .55, -.011), (-w * .55, -.011)], 0, 'lip', m)]

# ---- Hair: folded leaves run from the crown over the skull and flick at the tips ----
class Hair:
    def __init__(self, dark, light, low=-.175): self.dark, self.light, self.pieces, self.low = dark, light, [], low
    def cap(self, back=True, grow=1.06):
        angles = [30, 64, 102, 140, 170]
        self.pieces.append(loft([head_ring(y, k, grow, angles) for y, k in ((.060, 1.0), (.15, .95), (.215, .70), (.250, .25))], self.dark, fold=0, ink=False))
        if back:
            turn = [82, 110, 145, 180, 215, 250, 278]
            self.pieces.append(loft([[around(a, r, y) for a in turn] for r, y in ((.165, self.low), (.235, -.09), (.252, .09))], self.dark, closed=False, fold=0, ink=False))
        return self
    def leaf(self, azimuth, start, end, width, flick=.05, twist=0, lift=.262, stations=5, rise=0, thick=.026):
        """From polar angle `start` to `end` (0 is the crown), turning by `twist` on the way."""
        path = []
        for i in range(stations):
            t = i / (stations - 1); polar = math.radians(start + (end - start) * t); a = math.radians(azimuth + twist * t * t)
            r = lift + .016 * math.sin(math.pi * t) + flick * t ** 3
            path.append(on_head(math.sin(polar) * math.sin(a) * r, math.cos(polar) * r + rise * t ** 3, math.sin(polar) * math.cos(a) * r * .95))
        return self.along(path, width, thick=thick)
    def along(self, path, width, shape=None, center=H, thick=.026):
        n = len(path); shape = shape or ([.62, 1.0, .92, .60, 0] if n == 5 else [.7, 1.0, .75, 0] if n == 4 else [.6 + .4 * math.sin(math.pi * min(1, i / (n - 1) * 1.25)) for i in range(n - 1)] + [0])
        self.pieces.append(ridge(path, [width * k for k in shape], center, thick, self.dark, self.light)); return self

# ---- Clothes ----------------------------------------------------------------
class Coat:
    """An open coat. levels: (height, half width, half depth, opening in degrees, pleat)."""
    LONG = [(.190, .315, .270, 27, .15), (.330, .258, .216, 23, .10), (.500, .186, .150, 17, .02), (.640, .180, .138, 14, 0), (.775, .192, .134, 16, 0), (.845, .128, .100, 26, 0)]
    def __init__(self, color, lining, levels=LONG, n=15, wear=.20):
        self.levels, self.n, self.pieces = levels, n, []
        rows = range(len(levels))
        self.pieces.append(loft([[self.point(l, i) for i in range(n)] for l in rows], color, closed=False, fold=.004, wear=wear))
        self.pieces.append(flip(loft([[self.point(l, i, -.012) for i in range(n)] for l in rows], lining, closed=False, fold=0, ink=False)))
    def point(self, level, i, out=0.0):
        y, rx, rz, gap, pleat = self.levels[level]
        a = math.radians(gap + (360 - 2 * gap) * i / (self.n - 1)); k = 1 - (pleat if i % 2 else 0)
        return Vector((math.sin(a) * (rx * k + out), y, math.cos(a) * (rz * k + out)))
    def at(self, t, y, out=0.004):
        """A point on the cloth: t runs from the left front edge (0) round the back to the right one (1)."""
        rows = self.levels; level = min(max(k for k in range(len(rows)) if rows[k][0] <= y + 1e-6), len(rows) - 2)
        f = (y - rows[level][0]) / (rows[level + 1][0] - rows[level][0]); x = t * (self.n - 1); i = min(int(x), self.n - 2)
        low = self.point(level, i, out).lerp(self.point(level, i + 1, out), x - i); high = self.point(level + 1, i, out).lerp(self.point(level + 1, i + 1, out), x - i)
        return low.lerp(high, f)
    def trim(self, color, hem=.022, front=.020):
        if hem: self.pieces += ribbon([self.at(i / (self.n - 1), self.levels[0][0] + hem * .6, .006) for i in range(self.n)], hem, color)
        if front:
            for edge in (0, self.n - 1): self.pieces += ribbon([self.point(l, edge, .006) for l in range(len(self.levels) - 1)], front, color)
        return self
    def embroider(self, stars, links, color='silver', sizes=None, base=.016):
        spots = [self.at(t, y, .007) for t, y in stars]
        for index, p in enumerate(spots):
            size = (sizes or {}).get(index, base); out = outward(p)
            self.pieces.append(flat(star(4, size, size * .30), 0, color, Matrix.Translation(p) @ R('y', math.degrees(math.atan2(out.x, out.z)))))
        for a, b in links:
            p, q = spots[a], spots[b]; self.pieces.append(bar(p.lerp(q, .16), p.lerp(q, .84), .0045, .004, color, up=outward(p + q)))
        return self
    def badge(self, t, y, points, color, out=.008, **options):
        p = self.at(t, y, out); d = outward(p)
        self.pieces.append(flat(points, 0, color, Matrix.Translation(p) @ R('y', math.degrees(math.atan2(d.x, d.z))), **options)); return self
def ribbon(points, width, color, thick=.008, ink=False):
    return [bar(a, b, width, thick, color, up=outward(a + b), ink=ink) for a, b in zip(points, points[1:]) if (b - a).length > 1e-5]

def torso(color, skin='skin', wide=1.0):
    return [loft([ring(y, rx * wide, rz * wide, 8, 22.5) for y, rx, rz in ((.360, .150, .118), (.500, .150, .120), (.700, .158, .118), (.850, .095, .080))], color, fold=.003),
            loft([ring(.840, .068, .064, 8), ring(.920, .064, .060, 8)], skin, fold=0, ink=False)]
def shirt(color='card'):
    out = [sheet([(-.075, .845), (.075, .845), (.050, .720), (0, .620), (-.050, .720)], .012, color, ink=False).at(T(0, 0, .118))]
    for side in (-1, 1): out.append(sheet([(0, .850), (side * .088, .878), (side * .094, .800), (side * .044, .762)], .012, color, fold=.003, ink=False).at(T(0, 0, .134)))
    return out
def buttons(heights, color='gold', z=.124): return [flat(round_shape(.010, .010, 6), 0, color, T(0, y, z)) for y in heights]
def lapels(color, edge='gold'):
    return [sheet([(s * .062, .868), (s * .150, .840), (s * .158, .742), (s * .116, .716), (s * .056, .600), (s * .040, .640)], .014, color, edge=edge, fold=.003).at(T(0, 0, .146)) for s in (-1, 1)]
def collar(color, lining, edge, high=.955, wide=.262, lift=.030, gap=38):
    step = (360 - 2 * gap) / 8; angles = [gap + step * i for i in range(9)]
    def row(y, r, up=0.0, out=0.0):
        return [Vector((math.sin(math.radians(a)) * (r + out), y + up * (1 - math.cos(math.radians(a))) / 2, math.cos(math.radians(a)) * (r * .92 + out))) for a in angles]
    out = [loft([row(.832, .122), row(high, wide, lift)], color, closed=False, fold=.004, wear=.2), flip(loft([row(.834, .114), row(high + .002, wide - .008, lift)], lining, closed=False, fold=0, ink=False))]
    if edge: top = row(high + .002, wide, lift, .003); out += [bar(a, b, .018, .016, edge, up=outward(a + b)) for a, b in zip(top, top[1:])]
    return out
def belt(color='leather', y=.415): return [loft([ring(y, .163, .130, 10), ring(y + .040, .161, .128, 10)], color, caps=(False, False), fold=0), flat([(-.026, -.024), (.026, -.024), (.026, .024), (-.026, .024)], 0, 'gold', T(0, y + .020, .135))]

# ---- Limbs ------------------------------------------------------------------
def tube(points, radii, color, sides=7, fold=.003, **options):
    rings, points = [], [Vector(p) for p in points]
    for k, (p, r) in enumerate(zip(points, radii)):
        along = (points[min(len(points) - 1, k + 1)] - points[max(0, k - 1)]).normalized()
        u = along.cross(Vector((0, 0, 1)) if abs(along.z) < .9 else Vector((1, 0, 0))).normalized(); v = along.cross(u)
        rings.append([p + (u * math.cos(t) + v * math.sin(t)) * r for t in (i / sides * math.tau for i in range(sides))])
    piece = loft(rings, color, fold=fold, **options); f = piece.faces[0]
    n = (piece.verts[f[1]] - piece.verts[f[0]]).cross(piece.verts[f[2]] - piece.verts[f[0]])
    return flip(piece) if n.dot(piece.verts[f[0]] - points[0]) < 0 else piece
SL, SR = Vector((-.205, .790, 0)), Vector((.205, .790, 0))
def relaxed(side=-1): s = SL if side < 0 else SR; return s, s + Vector((side * .055, -.135, .008)), s + Vector((side * .092, -.250, .030)), s + Vector((side * .106, -.312, .040))
def raised(side=1): s = SR if side > 0 else SL; return s, s + Vector((side * .075, -.125, .030)), s + Vector((side * .118, -.052, .140)), s + Vector((side * .138, 0, .190))
def holding(side=-1): s = SL if side < 0 else SR; return s, s + Vector((side * .050, -.150, .020)), s + Vector((side * .015, -.200, .150)), s + Vector((side * -.030, -.200, .200))
def sleeve(pose, color, cuff, trim='gold', hand='skin', wide=1.0, inner='card'):
    shoulder, elbow, wrist, palm = pose; d = (wrist - elbow).normalized()
    out = [tube([shoulder + Vector((0, .045, 0)), shoulder, elbow, wrist], [.030, .064, .062, .068 * wide], color)]
    if cuff: out.append(tube([wrist - d * .045, wrist + d * .022], [.080 * wide, .092 * wide], cuff))
    if trim: out.append(tube([wrist + d * .010, wrist + d * .026], [.096 * wide, .097 * wide], trim, fold=0, ink=False))
    if inner: out.append(tube([wrist + d * .010, wrist + d * .044], [.062, .058], inner, fold=0, ink=False))
    if hand: out.append(tube([wrist + d * .034, palm - d * .012, palm + d * .030, palm + d * .052], [.038, .050, .046, .022], hand, sides=6, wear=.12))
    return out
def leg(side, trousers, boot, cuff=None, sole='ink', tall=True):
    x = side * .082; top = .215 if tall else .130
    return [loft([ring(top - .025, .058, .062, 7, cx=x), ring(.300, .066, .070, 7, cx=x), ring(.440, .078, .082, 7, cx=x)], trousers, fold=.003),
            loft([ring(.060, .062, .068, 7, cx=x), ring(top - .065, .066, .072, 7, cx=x), ring(top, .078, .084, 7, cx=x)], boot, fold=.003),
            loft([ring(top - .033, .083, .089, 7, cx=x), ring(top + .007, .087, .093, 7, cx=x)], cuff or boot, fold=0, ink=False),
            loft([ring(.000, .074, .118, 8, 22.5, cx=x, cz=.036), ring(.022, .078, .124, 8, 22.5, cx=x, cz=.036)], sole, fold=0),
            loft([ring(.022, .072, .116, 8, 22.5, cx=x, cz=.036), ring(.070, .066, .100, 8, 22.5, cx=x, cz=.026), ring(.100, .050, .060, 8, 22.5, cx=x, cz=.0)], boot, fold=.003)]
def tuning_fork(m, metal='silver', edge=0xb9c2cf, mend='gold', size=1.0):
    m = m @ S(size); handle = 'leatherDeep'
    prongs = [(-.064, .390), (-.036, .390), (-.036, .225), (-.022, .200), (.022, .200), (.036, .225), (.036, .390), (.064, .390), (.064, .212), (.036, .165), (.014, .148), (-.014, .148), (-.036, .165), (-.064, .212)]
    return [loft([ring(-.125, .013, sides=6), ring(-.105, .019, sides=6), ring(.100, .016, sides=6)], handle, fold=0).at(m), loft([ring(.095, .024, sides=6), ring(.125, .030, sides=6), ring(.150, .024, sides=6)], 'gold', fold=.002).at(m),
            loft([ring(-.132, .020, sides=6), ring(-.115, .023, sides=6)], 'gold', fold=0, ink=False).at(m), sheet(prongs, .030, metal, edge=edge, fold=.003).at(m),
            sheet([(-.070, .292), (-.030, .306), (-.030, .322), (-.070, .306)], .038, mend, edge='goldPale', ink=False).at(m), sheet([(.030, .246), (.070, .262), (.070, .278), (.030, .260)], .038, mend, edge='goldPale', ink=False).at(m)]

def person(name, body, head, arm_l, arm_r, leg_l, leg_r, extra=None, **options):
    parts = {'body': ((0, 0, 0), None, body), 'head': (tuple(H), 'body', head), 'armL': (tuple(SL), 'body', arm_l), 'armR': (tuple(SR), 'body', arm_r),
             'legL': ((-.082, .42, 0), None, leg_l), 'legR': ((.082, .42, 0), None, leg_r)}
    parts.update(extra or {})
    finish(name, {key: value for key, value in parts.items() if value[2] or key == 'body'}, **{**dict(reach=.32, longest=.22, outline=.0065, strength=.72), **options})
