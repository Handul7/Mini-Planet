# Papercut Kit

Code-native paper used directly by the browser, covered by the repository MIT
license. The homes, people, plants, and props are folded in Blender instead; see
[`art/README.md`](../../art/README.md).

## What is here

- `contours.js`: normalized leaf, pine, hull, stone, and blossom cutting shapes.
- `stationery/fiber.jpg`, `stationery/snow.jpg`: paper stock for the ground.
- `src/paper-style.js`: shared 128 x 128 seeded grain and cut geometry.
- `src/world/paper-assets.js`: the rose under Polaris and a few layered,
  vertex-colored building blocks for the editor palette.
- `src/world/harbor-kit.js`: curbs, hedges, and quay rails along a path.

## Rules

Keep facets flat and colors in the vertices so parts share one mesh. The ink
line belongs to the outer silhouette only. Avoid glossy surfaces, noisy decals,
and filler props. Every asset keeps a closed 3D silhouette from all sides.

House scale, door offsets, collision radii, placement, and saved layout keys
belong to the planet, not the art. Do not reset saved layouts for an art-only
update.

Run `node --test tests/*.test.mjs`, then check the running planet on desktop and
mobile before publishing.
