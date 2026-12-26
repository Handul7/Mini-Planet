"""Folded paper, built by script in Blender. No downloaded models.

Coordinates here are the planet's own: x right, y up, z towards the viewer.
Every piece is flat facets. Folds are worn a little lighter, cut edges show
cream card, corners collect shade, and big pieces carry a thin ink outline.
Build everything with: Blender --background --factory-startup --python art/build.py
"""
import bpy, bmesh, json, math, os, pickle, struct, tempfile
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

WORKBENCH = os.path.join(tempfile.gettempdir(), 'mini-planet-art')   # finished models wait here to be packed
ROLES = dict(fixed=0, leaf=1, evergreen=2, bloom=3, stone=4)            # the same numbers as src/world/folding.js

# ---- One palette for the whole planet ---------------------------------------
P = dict(
    card=0xf6eeda, ivory=0xf4e7cb, ink=0x2b2536,
    navy=0x36446b, navyDeep=0x2a3454, navySoft=0x53659a, slate=0x707c9e,
    gold=0xd9a94e, goldPale=0xf2d58c, silver=0xdfe3ea, starlight=0xfff3c4,
    leather=0x7a5238, leatherDeep=0x553725, wood=0xa8774e, woodDeep=0x7d5638,
    skin=0xf3cfae, blush=0xe89a86, lip=0xa8463f, hair=0x32374f, hairLight=0x474f70,
    stone=0xcdc6b6, stoneDeep=0xa39f98, leaf=0x7fae5e, leafDeep=0x5a8a52, coral=0xe07a5f,
    glass=0xffd98a,
    steel=0x4f6f8f, steelDeep=0x38536f, steelSoft=0x7394b2, bronze=0xb58548, bronzeDeep=0x8a6035, bronzeLight=0xd8ad6a, patina=0x5f9c8d, amber=0xffcf70,
    moon=0x7f889c, moonDeep=0x596176, moonSoft=0xa9b0c2, sand=0xcdbca2, ash=0x9b958f, ashLight=0xc0bab2,
    sage=0x8fb07f, sageDeep=0x5f8558, sageSoft=0xb6cfa4, straw=0xe6c27c, strawDeep=0xc99a52, ember=0xc4502f, emberLight=0xe57a48,
    teal=0x1f6470, tealDeep=0x154651, tealSoft=0x3f8f97, crystal=0x63d6cf, crystalLight=0xb4f3ea, raven=0x262936, ravenLight=0x3b4c58,
    violet=0x66559c, violetDeep=0x43386f, violetSoft=0x8b78c0, night=0x231d45, plum=0x6b5590, plumLight=0x9080b8,
)

def linear(color):
    if isinstance(color, str): color = P[color]
    if isinstance(color, int): color = [((color >> s) & 255) / 255 for s in (16, 8, 0)]
    else: return Vector(color)
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color])
def mix(a, b, t): return linear(a).lerp(linear(b), t)
def shade(a, k): return linear(a) * k

def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(axis, degrees): return Matrix.Rotation(math.radians(degrees), 4, axis.upper())
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))

class Piece:
    """Vertices and flat faces, each face with its own paper colour."""
    def __init__(self, verts, faces, colors, fold=0.0, wear=0.30, ink=True, turn=0.34, role='fixed'):
        self.verts = [Vector(v) for v in verts]
        self.faces = faces
        self.colors = colors if isinstance(colors, list) else [linear(colors)] * len(faces)
        self.fold, self.wear, self.ink, self.turn, self.role = fold, wear, ink, turn, role
    def at(self, matrix):
        self.verts = [matrix @ v for v in self.verts]
        if matrix.determinant() < 0: self.faces = [list(reversed(f)) for f in self.faces]
        return self
    def set(self, **options):
        for key, value in options.items(): setattr(self, key, value)
        return self

# ---- Shapes -----------------------------------------------------------------
def sheet(points, depth, color, edge='card', fold=0.0, wear=0.3, ink=True):
    """A cut card: front face at +z, cream along the cut."""
    n = len(points)
    if sum(points[i][0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * points[i][1] for i in range(n)) < 0:
        points = list(reversed(points))
    verts = [(x, y, depth / 2) for x, y in points] + [(x, y, -depth / 2) for x, y in points]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
    faces += [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    return Piece(verts, faces, [linear(color)] * 2 + [linear(edge)] * n, fold, wear, ink)

def loft(rings, color, closed=True, caps=(True, True), fold=0.004, wear=0.25, ink=True, tint=None):
    """Facets between rings of points, lowest ring first, counter-clockwise from above."""
    n, verts, faces, colors = len(rings[0]), [p for ring in rings for p in ring], [], []
    base = linear(color)
    for level in range(len(rings) - 1):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            faces.append([level * n + i, level * n + j, (level + 1) * n + j, (level + 1) * n + i])
            colors.append(tint(level, i, base) if tint else base * (1 + ((i * 7 + level * 5) % 5 - 2) * 0.025))
    if closed and caps[0]: faces.append(list(reversed(range(n)))); colors.append(base)
    if closed and caps[1]: faces.append([(len(rings) - 1) * n + i for i in range(n)]); colors.append(base)
    return Piece(verts, faces, colors, fold, wear, ink)

def ring(y, rx, rz=None, sides=8, turn=0.0, cx=0.0, cz=0.0, pleat=0.0):
    """Counter-clockwise seen from above; `pleat` pushes every other corner in."""
    rz = rx if rz is None else rz
    points = []
    for i in range(sides):
        a = math.radians(turn) + i / sides * math.tau
        k = 1 - (pleat if i % 2 else 0)
        points.append((cx + math.sin(a) * rx * k, y, cz + math.cos(a) * rz * k))
    return points

def box(w, h, d, color, fold=0.01, wear=0.3, ink=True):
    x, y, z = w / 2, h / 2, d / 2
    return loft([[(-x, -y, z), (x, -y, z), (x, -y, -z), (-x, -y, -z)], [(-x, y, z), (x, y, z), (x, y, -z), (-x, y, -z)]],
                color, fold=fold, wear=wear, ink=ink, tint=lambda l, i, b: b)

def bar(a, b, width, depth, color, up=(0, 0, 1), fold=0.0, ink=False):
    """A strip from a to b."""
    a, b, up = Vector(a), Vector(b), Vector(up)
    along = (b - a).normalized(); side = along.cross(up).normalized(); up = side.cross(along)
    s, u = side * width / 2, up * depth / 2
    return Piece([a - s + u, a + s + u, a + s - u, a - s - u, b - s + u, b + s + u, b + s - u, b - s - u],
                 [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0], [4, 5, 6, 7]], color, fold, 0.3, ink)

def strip(path, width, depth, colors, up=(0, 0, 1), fold=0.003, ink=True):
    """One continuous band folded along a path; colours alternate from fold to fold."""
    path, up, rings, tones = [Vector(p) for p in path], Vector(up), [], [linear(c) for c in colors]
    for i, p in enumerate(path):
        along = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized(); side = along.cross(up).normalized(); out = side.cross(along)
        s, u = side * width / 2, out * depth / 2; rings.append([p - s + u, p + s + u, p + s - u, p - s - u])
    piece = loft(rings, colors[0], fold=fold, ink=ink, tint=lambda level, i, b: tones[level % len(tones)])
    f = piece.faces[0]; n = (piece.verts[f[1]] - piece.verts[f[0]]).cross(piece.verts[f[2]] - piece.verts[f[0]])
    if n.dot(rings[0][0] - rings[0][3]) < 0: piece.faces = [list(reversed(q)) for q in piece.faces]
    return piece

def star(points, outer, inner, turn=0):
    return [(math.sin(a) * r, math.cos(a) * r) for a, r in
            ((math.radians(turn) + i * math.pi / points, outer if i % 2 == 0 else inner) for i in range(points * 2))]
def crescent(r, turn=30, bite=.82, shift=.36, n=11):
    """A moon with clean horns: a circle less a smaller one pushed towards `turn` degrees."""
    q, d, a0 = r * bite, r * shift, math.radians(turn); at = lambda a, k, off: (math.sin(a) * k + math.sin(a0) * off, math.cos(a) * k + math.cos(a0) * off)
    outer = math.acos((r * r + d * d - q * q) / (2 * r * d)); inner = math.atan2(r * math.sin(outer), r * math.cos(outer) - d)
    return [at(a0 + outer + (math.tau - 2 * outer) * i / (n - 1), r, 0) for i in range(n)] + [at(a0 - inner - (math.tau - 2 * inner) * i / (n - 1), q, d) for i in range(1, n - 1)]
def round_shape(rx, ry, sides=10, turn=0):
    return [(math.sin(a) * rx, math.cos(a) * ry) for a in (math.radians(turn) + i / sides * math.tau for i in range(sides))]

def lock(base, bend, tip, width, thick, center, color, steps=3, light=None, fold=0.003):
    """A folded paper spike with one ridge: hair, leaves, flames."""
    base, bend, tip, center = map(Vector, (base, bend, tip, center))
    profile = [0.70, 1.0, 0.72] if steps == 3 else [0.8 + 0.4 * math.sin(i / (steps - 1) * 2.4) * 0.8 for i in range(steps)]
    verts, faces, colors, c, l = [], [], [], linear(color), linear(light or color)
    for i in range(steps):
        t = i / steps
        p = base * (1 - t) ** 2 + bend * 2 * t * (1 - t) + tip * t * t
        along = ((bend - base) * (1 - t) + (tip - bend) * t).normalized()
        out = p - center; out = (out - along * out.dot(along)).normalized(); side = along.cross(out)
        w = width * profile[i] / 2
        verts += [p - side * w, p + out * thick * profile[i], p + side * w, p - out * thick * 0.35 * profile[i]]
    verts.append(tip)
    end = len(verts) - 1
    for i in range(steps):
        a, b = i * 4, (i + 1) * 4
        for k in range(4):
            j = (k + 1) % 4
            faces.append([a + k, a + j, end] if i == steps - 1 else [a + k, a + j, b + j, b + k])
            colors.append(l * 1.08 if k == 0 else c if k == 1 else c * 0.72)
    faces.append([3, 2, 1, 0]); colors.append(c * 0.7)
    piece = Piece(verts, faces, colors, fold, 0.22)
    # Keep the facets facing outwards whichever way the spike bends.
    f = faces[0]; n = (piece.verts[f[1]] - piece.verts[f[0]]).cross(piece.verts[f[2]] - piece.verts[f[0]])
    middle = (piece.verts[0] + piece.verts[1] + piece.verts[2] + piece.verts[3]) / 4
    if n.dot(sum((piece.verts[k] for k in f), Vector()) / len(f) - middle) < 0: piece.faces = [list(reversed(q)) for q in faces]
    return piece

def ridge(path, widths, center, thick, color, light):
    """A long folded leaf laid along a path, creased down the middle."""
    path, center = [Vector(p) for p in path], Vector(center); c, l = linear(color), linear(light)
    verts, faces, colors, last = [], [], [], len(path) - 1
    for i, p in enumerate(path[:-1]):
        along = (path[i + 1] - path[max(0, i - 1)]).normalized(); out = p - center
        out = (out - along * out.dot(along)).normalized(); side = along.cross(out); w = widths[i] / 2
        verts += [p - side * w - out * thick * .5, p + out * thick * .5, p + side * w - out * thick * .5]
    verts.append(path[-1]); tip = len(verts) - 1
    for i in range(last):
        a, b = i * 3, i * 3 + 3; end = i == last - 1
        for (x, y), tone in (((0, 1), l * (1.04 - i * .03)), ((1, 2), c), ((2, 0), c * .62)):
            faces.append([a + y, a + x, tip] if end else [a + y, a + x, b + x, b + y]); colors.append(tone)
    f = faces[0]; n = (verts[f[1]] - verts[f[0]]).cross(verts[f[2]] - verts[f[0]])
    if n.dot(verts[1] - center) < 0: faces = [list(reversed(q)) for q in faces]
    return Piece(verts, faces, colors)

# ---- From pieces to a finished model ----------------------------------------
def triangles(piece):
    """Fold lines are thin bevels in lighter paper; returns [(a, b, c, colour)] and hull data."""
    bm = bmesh.new(); layer = bm.faces.layers.float_vector.new('c')
    verts = [bm.verts.new(v) for v in piece.verts]
    for f, c in zip(piece.faces, piece.colors):
        try: face = bm.faces.new([verts[i] for i in f])
        except ValueError: continue
        face[layer] = c
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.normal_update()
    hull = []
    if piece.ink:
        copy = bm.copy(); bmesh.ops.triangulate(copy, faces=copy.faces); copy.normal_update()
        hull = [[(l.vert.co.copy(), l.vert.normal.copy()) for l in f.loops] for f in copy.faces]
        copy.free()
    if piece.fold:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > piece.turn]
        if edges:
            made = bmesh.ops.bevel(bm, geom=edges, offset=piece.fold, offset_type='OFFSET', segments=1, affect='EDGES', clamp_overlap=True)
            for face in made['faces']:
                own = Vector(face[layer]); worn = own.lerp(linear('card'), piece.wear)
                face[layer] = own * min(1 + piece.wear * 2.4, worn.length / max(own.length, 1e-6))
    bmesh.ops.triangulate(bm, faces=bm.faces)
    role = ROLES[piece.role]
    out = [(*(l.vert.co.copy() for l in f.loops), Vector(f[layer]), role) for f in bm.faces if f.calc_area() > 1e-9]
    bm.free()
    return out, hull

STEPS = 16                                  # places between two 16-bit positions where the middle of a side may land
SHADE = (0.40, 0.36, 0.50)                  # what is left of red, green and blue in the deepest corner
DEEPEST = 63                                # shade is kept in this many steps: finer than an eye can tell on paper

def facing(a, b, c):
    """Which way a triangle faces, to one decimal, as one number. The browser does these very sums: keep them in this order."""
    u, v = [y - x for x, y in zip(a, b)], [y - x for x, y in zip(a, c)]
    x, y, z = float(u[1] * v[2] - u[2] * v[1]), float(u[2] * v[0] - u[0] * v[2]), float(u[0] * v[1] - u[1] * v[0])
    length = math.sqrt(x * x + y * y + z * z)
    if not length: return 9261
    return (math.floor(x / length * 10 + 0.5) + 10) * 441 + (math.floor(y / length * 10 + 0.5) + 10) * 21 + math.floor(z / length * 10 + 0.5) + 10

def unfold(rows, faces, longest):
    """
    Halves the longest side of every triangle until none is longer than `longest`, so that shade has corners to sit on.
    Whole numbers only: src/world/paper-models.js does the same sums and must arrive at the very same corners,
    because the file keeps the triangles as they were cut and, of the corners that unfolding adds, only the shade.
    """
    middles, parents, out, limit = {}, {}, [], longest * longest
    for number, face in enumerate(faces):
        queue = [face]
        while queue:
            a, b, c = queue.pop()
            A, B, C = rows[a], rows[b], rows[c]
            side, p, q, r = sum((x - y) ** 2 for x, y in zip(A, B)), a, b, c
            bc = sum((x - y) ** 2 for x, y in zip(B, C))
            if bc > side: side, p, q, r = bc, b, c, a
            ca = sum((x - y) ** 2 for x, y in zip(C, A))
            if ca > side: side, p, q, r = ca, c, a, b
            if not longest or side <= limit: out.append((a, b, c, number)); continue
            key = (p, q) if p < q else (q, p)
            m = middles.get(key)
            if m is None:
                m = middles[key] = len(rows); parents[m] = (p, q)
                rows.append(tuple((x + y) >> 1 for x, y in zip(rows[p], rows[q])))
            queue += [(p, m, r), (m, q, r)]
    return out, parents

def hemisphere(count):
    golden = math.pi * (3 - math.sqrt(5))
    return [Vector((math.cos(i * golden) * math.sqrt((i + 0.5) / count), math.sin(i * golden) * math.sqrt((i + 0.5) / count),
                    math.sqrt(1 - (i + 0.5) / count))) for i in range(count)]

LIGHT = ('glass', 'glow', 'snow')           # these keep their own light or lie on top, so no shade is baked in
def finish(name, parts, reach, longest, outline, strength=0.75, ground=True, rays=40, choices=()):
    """
    parts: {'joint' or 'joint:slot': (pivot, parent or None, [pieces])}. A joint can turn;
    a slot is a second mesh on the same joint that gets its own material in the browser.
    choices: groups of which one is worn at a time, the usual one first. A joint `girl-pilot-hat` is there only
    with both; things never worn together throw no shade on each other. A joint without pieces only carries others.
    """
    built = {}
    for part, (pivot, parent, pieces) in parts.items():
        tris, hulls = [], []
        for piece in pieces:
            t, h = triangles(piece); tris += t; hulls += h
        built[part] = (tris, hulls)
    dirs, trees = hemisphere(rays), {}
    known = {word for group in choices for word in group}
    words = lambda part: frozenset(part.partition(':')[0].split('-')[:-1]) & known
    def company(part):
        """What stands round a part: all that is worn with it, and the usual choice where it leaves one open."""
        worn = words(part) | {group[0] for group in choices if not words(part) & set(group)}
        if worn not in trees:
            points = [p for other in parts if other.split(':')[-1] != 'snow' and words(other) <= worn for t in built[other][0] for p in t[:3]]
            faces = [(i, i + 1, i + 2) for i in range(0, len(points), 3)]
            if ground:
                k = len(points); points += [Vector((-50, 0, -50)), Vector((-50, 0, 50)), Vector((50, 0, 50)), Vector((50, 0, -50))]
                faces += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
            trees[worn] = BVHTree.FromPolygons(points, faces)
        return trees[worn]
    def open_sky(tree, p, n):
        t = n.orthogonal().normalized(); b = n.cross(t); light = 0
        for d in dirs:
            hit = tree.ray_cast(p, t * d.x + b * d.y + n * d.z, reach)[3]
            light += 1 if hit is None else (hit / reach) ** 0.7
        return light / rays
    ink, out, drawn, blob = linear('ink'), [], 0, bytearray()
    for part, (pivot, parent, pieces) in parts.items():
        tris, hulls = built[part]; joint, _, slot = part.partition(':'); lit = slot in LIGHT
        pivot = Vector(parts[joint][0] if joint in parts else pivot)
        hulls = [[p + n * outline - pivot for p, n in reversed(tri)] for tri in hulls] if outline else []
        cut = [[v - pivot for v in t[:3]] for t in tris]
        parent_pivot = Vector(parts[parent][0]) if parent else Vector()
        place_of = dict(name=joint, slot=slot or 'paper', parent=parent or '', at=[round(x, 5) for x in pivot - parent_pivot])
        if not pieces: out.append(dict(place_of, points=0, faces=0, hull=0, colors=0, spots=0)); continue
        if not cut and not hulls: continue
        size = math.ceil(max(abs(x) for t in cut + hulls for p in t for x in p) * 1e5) / 1e5 or 1
        grid = lambda p: tuple(round(x / size * 32767) * STEPS for x in p)
        # The file keeps every place once and every triangle as three places, a colour and a role.
        # A corner (`row`) is a place seen in one colour, role and facing; the browser finds them again in this order.
        places, points, colours = [], {}, {}
        rows, index, tones, roles, kinds, spots = [], {}, [], [], [], {}
        def point(place):
            if place not in points: points[place] = len(places); places.append(place)
            return points[place]
        def tone(colour): return colours.setdefault(tuple(min(65535, max(0, round(math.sqrt(max(0, x)) * 65535))) for x in colour), len(colours))
        def corner(at, colour, role, way):
            key = (at, colour, role, way)
            if key not in index:
                if way is not None: spots.setdefault((at, way), len(rows))          # shade is shared by all colours of a spot
                index[key] = len(rows); rows.append(places[at]); tones.append(colour); roles.append(role); kinds.append(way)
            return index[key]
        faces, normals, edge = [], [], []
        for (a, b, c, colour, role), t in zip(tris, cut):
            around = [grid(p) for p in t]
            if len(set(around)) < 3: continue
            n = (b - a).cross(c - a).normalized()
            faces.append((*(point(p) for p in around), tone(colour), role, facing(*([x // STEPS for x in p] for p in around)))); normals.append(n)
        for tri in hulls:                         # the ink line comes last and is never halved
            around = [grid(p) for p in tri]
            if len(set(around)) == 3: edge.append(tuple(point(p) for p in around))
        if not faces and not edge: continue
        black = tone(ink) if edge else 0
        cut = [tuple(corner(at, f[3], f[4], f[5]) for at in f[:3]) for f in faces]
        for tri in edge: [corner(at, black, 0, None) for at in tri]
        kept, halve = len(rows), 0 if lit else round(longest / size * 32767 * STEPS)
        assert lit or halve >= 64, 'too fine to halve in whole numbers'
        made, parents = unfold(rows, cut, halve)
        assert len(rows) < 65536 and len(colours) < 65536, 'split this mesh'
        for m in range(kept, len(rows)): p = parents[m][0]; tones.append(tones[p]); roles.append(roles[p]); kinds.append(kinds[p])
        dark = [0] * len(rows)
        if not lit:
            seen, scale, tree = {}, size / (32767 * STEPS), company(part)
            for a, b, c, number in made:
                n = normals[number]; around = [Vector(rows[i]) * scale + pivot for i in (a, b, c)]; middle = (around[0] + around[1] + around[2]) / 3
                for i, p in zip((a, b, c), around):
                    light = seen.setdefault((rows[i], kinds[i]), [0, 0]); light[0] += open_sky(tree, p.lerp(middle, 0.14) + n * reach * 0.004, n); light[1] += 1
            for i, key in enumerate(zip(rows, kinds)):
                if key in seen: dark[i] = round((1 - seen[key][0] / seen[key][1]) * strength * DEEPEST)
        codes, high = [], 0                       # a place is named by how far back it was first used; 0 is a new one
        for at in (at for f in faces + edge for at in f[:3]):
            codes.append(high - at); high += at == high
        data = b''.join(planes(steps([place[k] // STEPS for place in places])) for k in range(3))
        data += b''.join(planes([c[k] for c in colours], 2) for k in range(3)) + planes(codes, 2)
        data += planes([f[3] for f in faces], 2) + bytes(f[4] for f in faces)
        if not lit:                               # a spot's shade follows the spot before; a middle's follows its two ends
            order = [dark[row] for row in spots.values()]
            data += bytes((v - (order[i - 1] if i else 0)) & 255 for i, v in enumerate(order))
            data += bytes((dark[m] - ((dark[parents[m][0]] + dark[parents[m][1]] + 1) >> 1)) & 255 for m in range(kept, len(rows)))
        out.append(dict(place_of, size=size,
                        points=len(places), faces=len(faces), hull=len(edge), colors=len(colours), ink=black, longest=halve,
                        spots=0 if lit else len(spots), rows=kept, folded=len(rows), made=len(made)))
        blob += data; drawn += len(made) + len(edge)
    os.makedirs(WORKBENCH, exist_ok=True)
    with open(os.path.join(WORKBENCH, name + '.pickle'), 'wb') as f: pickle.dump((out, bytes(blob), drawn), f)
    print(f'MADE {name}: {drawn} triangles, {len(out)} meshes, {len(blob) / 1024:.0f} KB')

def steps(values):
    """Steps from the number before, with the sign in the lowest bit, so that gzip finds the pattern."""
    last, out = 0, []
    for v in values: d = v - last; last = v; out.append(d * 2 if d >= 0 else -d * 2 - 1)
    return out

def planes(values, count=3):
    """All the low bytes, then all the next ones: `count` planes."""
    return b''.join(bytes((v >> s) & 255 for v in values) for s in range(0, count * 8, 8))
