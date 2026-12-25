"""Everything that grows. Roles tell the browser what the seasons may recolour: leaf, evergreen, bloom and stone."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random

def trunk(path, sides=5, color='wood'):
    """[(x, y, z, r)] from the ground up."""
    return loft([ring(y, r, None, sides, 0, x, z) for x, y, z, r in path], color, caps=(False, True), fold=0)
def parasol(at, r, h, dark, light, pleats=8, turn=0, lean=0, role='leaf', profile=((0, .86), (.24, 1.0), (.62, .80), (.90, .38)), sag=0):
    """A pleated paper parasol, closed below."""
    n = pleats * 2; c, l = linear(dark), linear(light)
    rows = [[(x, y - (sag * r if i % 2 == 0 else 0) * (1 if level == 0 else 0), z) for i, (x, y, z) in enumerate(ring(y0 * h, r * k, None, n, turn, pleat=.17 * k))] for level, (y0, k) in enumerate(profile)]
    top = loft(rows + [[(0, h, 0)] * n], dark, caps=(False, False), fold=0, tint=lambda level, i, b: (l if i % 2 else c) * (.90 + level * .06))
    under = loft([rows[0], [(0, h * .24, 0)] * n], dark, caps=(False, False), fold=0, ink=False, tint=lambda level, i, b: c * .60)
    under.faces = [list(reversed(f)) for f in under.faces]; m = T(*at) @ R('z', lean)
    return [top.at(m).set(role=role), under.at(m).set(role=role)]
def pebble(at, size, color, seed, role='stone', count=16, tone=.10):
    """A crumpled ball of paper: the hull of scattered points."""
    rnd = random.Random(seed); bm = bmesh.new()
    for d in hemisphere(count): k = .82 + rnd.random() * .30; bm.verts.new((d.x * size[0] * k, d.z * size[1] * k, d.y * size[2] * k)); bm.verts.new((d.x * size[0] * k * .92, -.10 * size[1], d.y * size[2] * k * .92))
    made = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges); bm.normal_update(); bm.verts.index_update()
    verts, faces, colors = [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], []
    if sum(f.normal.dot(f.calc_center_median()) for f in bm.faces) < 0: faces = [list(reversed(f)) for f in faces]
    base = linear(color); colors = [base * (1 + (rnd.random() - .5) * 2 * tone) for _ in faces]; bm.free()
    return Piece(verts, faces, colors, fold=0, role=role).at(T(*at) @ R('y', rnd.random() * 360))
def leaf(path, widths, dark, light, center=(0, -1, 0), thick=.012, role='leaf', ink=False):
    piece = ridge(path, widths, center, thick, dark, light); piece.ink = ink; return piece.set(role=role)
def plant(name, pieces, outline=.010, reach=.5, strength=.62, longest=.6): finish(name, {name: ((0, 0, 0), None, pieces)}, reach=reach, longest=longest, outline=outline, strength=strength, rays=32)

# ---- Trees ----
GREEN = (0x659a58, 0x78aa62, 0x7fb068, 0x95c274)
CROWNS = (((-.09, .64, 0), .45, .50), ((.27, .73, .07), .31, .38), ((-.02, .99, .02), .37, .50))
def flower(petal, heart):
    """Five petals in a shallow cup, seen only from outside: a fan of folds round a small heart."""
    p, h = linear(petal), linear(heart)
    rim = [(x, y, -.012 if i % 2 else .016) for i, (x, y) in enumerate(star(5, .084, .050))]; core = [(x * .30, y * .30, .030) for x, y in star(5, .084, .084)[::2]]
    return [Piece(rim + [(0, 0, .012)], [[(i + 1) % 10, i, 10] for i in range(10)], [p * (1.0 if i % 2 else .90) for i in range(10)], fold=0, ink=False), Piece(core, [[4, 3, 2, 1, 0]], [h], fold=0, ink=False)]
def blossoms(petal, heart):
    """Paper flowers pinned all round the crowns."""
    out = []
    for i, (crown, turn, high) in enumerate(((0, 20, .30), (0, 95, .44), (0, 165, .28), (0, 215, .46), (0, 285, .32), (1, 40, .34), (1, 100, .52), (1, 170, .34), (2, 5, .40), (2, 75, .26), (2, 140, .46), (2, 200, .28), (2, 265, .44), (2, 325, .30))):
        (x, y, z), r, h = CROWNS[crown]; wide = 1.0 - (high - .24) / .38 * .20; far = r * wide * .955 + .006; at = T(x + math.sin(math.radians(turn)) * far, y + h * high, z + math.cos(math.radians(turn)) * far) @ R('y', turn) @ R('x', -18 - high * 40) @ R('z', i * 31)
        out += [part.at(at).set(role='bloom') for part in flower(petal, heart)]
    return out
def round_tree(name, tones, role, flowers=None):
    a, b, c, d = tones
    plant(name, [trunk([(0, 0, 0, .125), (0, .12, 0, .080), (.02, .52, 0, .060), (-.02, .86, 0, .040)]), bar((.02, .44, 0), (.24, .74, .05), .045, .045, 'wood', ink=True),
                 *parasol(*CROWNS[0], a, b, 8, role=role), *parasol(*CROWNS[1], b, d, 6, 10, -8, role=role), *parasol(*CROWNS[2], c, d, 7, 12, 4, role=role), *(blossoms(*flowers) if flowers else [])])
round_tree('round', GREEN, 'leaf')
round_tree('blossom', (0xf09ab2, 0xf7b3c4, 0xf9bfcc, 0xffdbe2), 'stone', (0xfff3f3, 0xe8899b))
round_tree('cream', (0xf2d9b8, 0xfbeacb, 0xf7e2c4, 0xfff6e0), 'stone', (0xffffff, 0xf0b54e))
def pine(name, tones):
    pieces = [trunk([(0, 0, 0, .10), (0, .30, 0, .07)])]
    for i in range(4):
        dark, light = tones[i], tones[i + 1]; r = .52 - i * .105; pieces += parasol((0, .20 + i * .27, 0), r, .52 - i * .03, dark, light, 7 - i // 2, i * 17, 0, 'evergreen', ((0, 1.0), (.42, .56)), sag=.16)
    plant(name, pieces)
pine('pine', (0x3f7f5b, 0x4a8d62, 0x579a6b, 0x67a876, 0x7ab985)); pine('bluePine', (0x5b8a90, 0x6e9e9d, 0x80aea9, 0x95beb6, 0xa9cdc4))
plant('poplar', [trunk([(0, 0, 0, .085), (0, .10, 0, .055), (0, .42, 0, .045)], color=0xd9cdb8), *parasol((0, .34, 0), .25, 1.32, 0x72a95c, 0x93c471, 7, role='leaf', profile=((0, .52), (.16, .92), (.40, 1.0), (.68, .72), (.88, .36)))])
def palm():
    path = [(0, 0, 0, .10), (.03, .30, 0, .070), (.09, .60, 0, .060), (.18, .88, 0, .055), (.30, 1.13, 0, .050)]; top = Vector((.30, 1.16, 0))
    pieces = [loft([ring(y, r * (1.12 if i % 2 else .9), None, 6, 0, x, z) for i, (x, y, z, r) in enumerate([(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0, p[3] + (q[3] - p[3]) * t) for p, q in zip(path, path[1:]) for t in (0, .5)] + [path[-1]])], 0xa67c55, caps=(False, True), fold=0)]
    for i in range(8):
        a = i / 8 * math.tau + .2; d = Vector((math.cos(a), 0, math.sin(a))); far = .62 + (i % 2) * .10
        pieces.append(leaf([top, top + d * far * .42 + Vector((0, .15, 0)), top + d * far * .82 + Vector((0, .02, 0)), top + d * far * 1.12 + Vector((0, -.22, 0))], [.05, .20, .15, 0], 0x4f9660, 0x7cbf72, center=top - Vector((0, 3, 0)), thick=.05, role='evergreen', ink=True))
    return pieces + [pebble(top + Vector(p), (.072, .075, .072), 0x8d5b3b, 3 + i, 'fixed', 8) for i, p in enumerate(((.07, -.08, .05), (-.05, -.09, -.05), (.01, -.10, .08)))]
plant('palm', palm())
def cactus():
    def limb(path, r, dark, light):
        c, l = linear(dark), linear(light); n = 10
        rows = [ring(y, r * k, None, n, 0, x, z, .20) for x, y, z, k in path]
        return loft(rows + [[(path[-1][0], path[-1][1] + r * .55, path[-1][2])] * n], dark, caps=(False, False), fold=0, tint=lambda level, i, b: l if i % 2 else c).set(role='stone')
    return [limb([(0, 0, 0, .92), (0, .30, 0, 1), (0, .74, 0, 1), (0, .90, 0, .70)], .155, 0x4f8b68, 0x7cb389), limb([(.13, .38, 0, .55), (.27, .42, 0, .85), (.31, .56, 0, 1), (.31, .70, 0, .75)], .095, 0x5f9b74, 0x8cc095), limb([(-.13, .28, 0, .55), (-.26, .32, .02, .85), (-.29, .46, .02, 1), (-.29, .62, .02, .75)], .095, 0x5f9b74, 0x8cc095),
            loft([ring(.94, .035, sides=5), ring(1.03, .085, sides=10, pleat=.35)], 0xf08a9a, fold=0, ink=False), loft([ring(1.02, .030, sides=5), ring(1.05, .012, sides=5)], 'goldPale', fold=0, ink=False), loft([ring(.76, .02, sides=5, cx=.31), ring(.82, .055, sides=8, cx=.31, pleat=.35)], 0xf4a6b1, fold=0, ink=False)]
plant('cactus', cactus())

# ---- Low things ----
def boulder(name, color, seed): plant(name, [pebble((0, .04, 0), (.36, .36, .30), color, seed), pebble((.29, .02, .15), (.17, .20, .16), shade(color, .90), seed + 4, count=11)], outline=.009)
boulder('redRock', 0xcf7d52, 7); boulder('greyRock', 0xa7aeb8, 11); boulder('darkRock', 0x6d6270, 13)
def bush(name, tones, berry=None):
    pieces = parasol((0, .0, 0), .27, .34, tones[0], tones[1], 6) + parasol((.22, 0, .05), .19, .24, tones[1], tones[2], 5, 20) + parasol((-.18, 0, .11), .19, .25, tones[1], tones[2], 5, 40)
    if berry: pieces += [pebble((math.cos(i * 2.4) * .20, .22 + (i % 2) * .06, math.sin(i * 2.4) * .18), (.034, .034, .034), berry, i, 'bloom', 5).set(ink=False) for i in range(5)]
    plant(name, pieces, outline=.008)
bush('bush', GREEN); bush('berryBush', (0x5c9a63, 0x6eab6c, 0x82b975, 0x95c883), 0xe25f5f)
def mushroom(name, dark, light, spot=0xfff6e6):
    n, c, l = 12, linear(dark), linear(light); at = lambda a, t: Vector((math.sin(t) * math.cos(a) * .41, .40 + math.cos(t) * .36, math.sin(t) * math.sin(a) * .41))
    cap = loft([ring(.36, .39, None, n, pleat=.03), ring(.44, .42, None, n), ring(.60, .33, None, n), ring(.73, .17, None, n), [(0, .78, 0)] * n], dark, caps=(False, False), fold=0, tint=lambda level, i, b: (l if i % 2 else c) * (.94 + level * .04)).set(role='stone')
    gills = loft([ring(.36, .39, None, n, pleat=.03), ring(.43, .09, None, n)], 0xe9d3b6, caps=(False, False), fold=0, ink=False, tint=lambda level, i, b: b * (1.0 if i % 2 else .82)); gills.faces = [list(reversed(f)) for f in gills.faces]
    dots = []
    for i in range(6):
        a, t = i * 2.4, .16 if i == 0 else .64 + (i % 2) * .30; p = at(a, t); d = (p - Vector((0, .40, 0))).normalized(); u = Vector((-math.sin(a), 0, math.cos(a))); w = d.cross(u)
        dots.append(sheet(round_shape(.062 - (i % 3) * .010, .062 - (i % 3) * .010, 7), .035, spot, edge=spot, ink=False).at(Matrix(((u.x, w.x, d.x, p.x), (u.y, w.y, d.y, p.y), (u.z, w.z, d.z, p.z), (0, 0, 0, 1)))))
    plant(name, [loft([ring(0, .13, sides=7), ring(.08, .10, sides=7), ring(.40, .075, sides=7)], 0xf5ead6, caps=(False, False), fold=0), loft([ring(.30, .13, sides=8, pleat=.14), ring(.35, .085, sides=8)], 'card', caps=(False, False), fold=0, ink=False), cap, gills, *dots], outline=.009)
mushroom('mushroom', 0xd24a41, 0xe56a5a); mushroom('goldMushroom', 0xe39c40, 0xf3ba66)

# ---- Flowers and grass: small, light and without ink, so a meadow stays calm ----
def bouquet(name, petals, hearts):
    patch = []
    def flower(x, z, h, size, petal, heart, turn, tip):
        top = Vector((x + math.sin(math.radians(turn)) * tip, h, z + math.cos(math.radians(turn)) * tip)); m = Matrix.Translation(top) @ R('y', turn) @ R('x', 20)
        patch.append(loft([ring(0, .012, sides=3, cx=x, cz=z), ring(h, .009, sides=3, cx=top.x, cz=top.z)], 'leaf', caps=(False, False), fold=0, ink=False).set(role='bloom'))
        for i in range(5):                                     # five petals, each creased once
            a = i / 5 * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); s = Vector((math.cos(a), 0, -math.sin(a))); up = Vector((0, size, 0)); c = linear(petal)
            verts = [Vector((0, 0, 0)), d * size * .66 - s * size * .42 + up * .24, d * size + up * .32, d * size * .66 + s * size * .42 + up * .24]
            patch.append(Piece(verts, [[0, 2, 1], [0, 3, 2], [0, 1, 2, 3]], [c * .93, c * 1.05, c * .74], ink=False, role='bloom').at(m))
        patch.append(loft([ring(size * .05, size * .24, sides=5), ring(size * .26, size * .12, sides=5)], heart, caps=(False, True), fold=0, ink=False).set(role='bloom').at(m))
        for side in (-1, 1): patch.append(leaf([(x, .02, z), (x + side * .050, h * .34, z + .02), (x + side * .110, h * .40, z + .03)], [.036, .050, 0], 'leaf', 0xa3c573, center=(x, -1, z), thick=.010, role='bloom'))
    flower(0, 0, .27, .098, petals[0], hearts[0], 20, .03); flower(-.15, .06, .20, .086, petals[1], hearts[1], -60, .03); flower(.13, -.08, .22, .084, petals[2], hearts[0], 130, .03)
    plant(name, patch, outline=0, reach=.25, strength=.40)
bouquet('pinkFlowers', (0xf491ae, 0xffd3dd, 0xffb4c8), ('goldPale', 'gold'))
bouquet('warmFlowers', (0xffcf5c, 0xfff0bf, 0xffab70), ('wood', 'gold'))
bouquet('whiteFlowers', (0xffffff, 0xd3e1ff, 0xc3b4f2), ('goldPale', 'gold'))
def tuft(name, tones):
    blades = []
    for i in range(6):
        a = i * 2.4; d = Vector((math.cos(a), 0, math.sin(a))); h = .17 + (i % 3) * .05; o = d * .03
        blades.append(leaf([o, o + d * .05 + Vector((0, h * .62, 0)), o + d * .13 + Vector((0, h, 0))], [.040, .046, 0], shade(tones[i % 3], .92), shade(tones[(i + 1) % 3], 1.06), center=(0, h, 0) if i else (0, 0, -1), thick=.012))
    plant(name, blades, outline=0, reach=.2, strength=.45)
tuft('tuft', (0x7fb862, 0x94c86f, 0x6ea657)); tuft('dryTuft', (0xd9b36a, 0xc99a55, 0xe6c884))
