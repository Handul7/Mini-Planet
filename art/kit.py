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

def refine(tris, longest):
    done, queue = [], list(tris)
    while queue:
        a, b, c, color, role = queue.pop()
        sides = [((a - b).length, a, b, c), ((b - c).length, b, c, a), ((c - a).length, c, a, b)]
        size, p, q, r = max(sides, key=lambda s: s[0])
        if size <= longest: done.append((a, b, c, color, role)); continue
        m = (p + q) / 2
        queue += [(p, m, r, color, role), (m, q, r, color, role)]
    return done

def hemisphere(count):
    golden = math.pi * (3 - math.sqrt(5))
    return [Vector((math.cos(i * golden) * math.sqrt((i + 0.5) / count), math.sin(i * golden) * math.sqrt((i + 0.5) / count),
                    math.sqrt(1 - (i + 0.5) / count))) for i in range(count)]

LIGHT = ('glass', 'glow', 'snow')           # these keep their own light or lie on top, so no shade is baked in
def finish(name, parts, reach, longest, outline, strength=0.75, ground=True, rays=40):
    """
    parts: {'joint' or 'joint:slot': (pivot, parent or None, [pieces])}. A joint can turn;
    a slot is a second mesh on the same joint that gets its own material in the browser.
    """
    built, every = {}, []
    for part, (pivot, parent, pieces) in parts.items():
        tris, hulls = [], []
        for piece in pieces:
            t, h = triangles(piece); tris += t; hulls += h
        if part.split(':')[-1] not in LIGHT: tris = refine(tris, longest)
        built[part] = (tris, hulls); every += [t for t in tris if part.split(':')[-1] != 'snow']
    points = [p for t in every for p in t[:3]]
    faces = [(i, i + 1, i + 2) for i in range(0, len(points), 3)]
    if ground:
        k = len(points); points += [Vector((-50, 0, -50)), Vector((-50, 0, 50)), Vector((50, 0, 50)), Vector((50, 0, -50))]
        faces += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    tree, dirs, tint = BVHTree.FromPolygons(points, faces), hemisphere(rays), Vector((0.40, 0.36, 0.50))
    def open_sky(p, n):
        t = n.orthogonal().normalized(); b = n.cross(t); light = 0
        for d in dirs:
            hit = tree.ray_cast(p, t * d.x + b * d.y + n * d.z, reach)[3]
            light += 1 if hit is None else (hit / reach) ** 0.7
        return light / rays
    ink, out, drawn, blob = linear('ink'), [], 0, bytearray()
    for part, (pivot, parent, _) in parts.items():
        tris, hulls = built[part]; joint, _, slot = part.partition(':'); lit = slot in LIGHT
        pivot = Vector(parts[joint][0] if joint in parts else pivot)
        normals = [(t[1] - t[0]).cross(t[2] - t[0]).normalized() for t in tris]
        seen, keys = {}, []
        for t, n in zip(tris, normals):
            middle = (t[0] + t[1] + t[2]) / 3
            for p in t[:3]:
                key = (*(round(x, 4) for x in p), *(round(x, 1) for x in n))
                if key not in seen: seen[key] = [0, 0]
                if not lit:
                    seen[key][0] += open_sky(p.lerp(middle, 0.14) + n * reach * 0.004, n); seen[key][1] += 1
                keys.append(key)
        corners = []
        for index, t in enumerate(tris):
            for k in range(3):
                light, count = seen[keys[index * 3 + k]]
                dark = 0 if not count else (1 - light / count) * strength
                corners.append((t[k] - pivot, [c * (1 - dark * (1 - tint[i])) for i, c in enumerate(t[3])], t[4]))
        solid = len(corners)                      # what casts a shadow: the paper without its ink line
        if outline:
            for tri in hulls: corners += [(p + n * outline - pivot, ink, 0) for p, n in reversed(tri)]
        if not corners: continue
        parent_pivot = Vector(parts[parent][0]) if parent else Vector()
        info, data = squeeze(corners); drawn += info['corners'] // 3
        out.append(dict(name=joint, slot=slot or 'paper', parent=parent or '', solid=solid, at=[round(x, 5) for x in pivot - parent_pivot], **info)); blob += data
    os.makedirs(WORKBENCH, exist_ok=True)
    with open(os.path.join(WORKBENCH, name + '.pickle'), 'wb') as f: pickle.dump((out, bytes(blob)), f)
    print(f'MADE {name}: {drawn} triangles, {len(out)} meshes, {len(blob) / 1024:.0f} KB')

def squeeze(corners):
    """Shared corners, 16-bit positions, 8-bit colours (square root) and steps instead of values, so gzip finds the pattern."""
    size = max(max(abs(x) for x in p) for p, _, _ in corners) or 1
    index, order = {}, []
    for p, c, role in corners:
        key = (*(round(x / size * 32767) for x in p), *(min(255, max(0, round(math.sqrt(max(0, x)) * 255))) for x in c), role)
        order.append(index.setdefault(key, len(index)))
    rows = list(index)
    def steps(values):
        last, out = 0, []
        for v in values: d = v - last; last = v; out.append(d * 2 if d >= 0 else -d * 2 - 1)
        return out
    assert len(rows) < 32768, 'split this mesh'
    data = b''.join(planes(steps([r[k] for r in rows])) for k in range(3))
    data += b''.join(bytes((v - (rows[i - 1][k] if i else 0)) & 255 for i, v in enumerate(r[k] for r in rows)) for k in range(3, 6))
    data += bytes(r[6] for r in rows) + planes(steps(order))
    return dict(size=round(size, 5), rows=len(rows), corners=len(order)), data

def planes(values):
    """Low bytes, then the next eight bits, then the odd last bit: three planes of a 17-bit step."""
    return b''.join(bytes((v >> s) & 255 for v in values) for s in (0, 8, 16))
