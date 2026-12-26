# Papercut Kit

Code-native paper used directly by the browser, covered by the repository MIT
license. The six residents
and their homes need a credit (CC BY 4.0, `LICENSE-CHARACTERS.md`). The homes, people, plants, and props are folded in Blender instead; see
[`art/README.md`](../../art/README.md).

## What is here

- `stationery/fiber.jpg`: paper stock for the ground.
- `src/paper-style.js`: shared 128 x 128 seeded grain.
- `src/world/paper-assets.js`: the rose under Polaris.
- `src/world/village-paving.js`: paper stones and the curbs along a street.

## Rules

Keep facets flat and colors in the vertices so parts share one mesh. The ink
line belongs to the outer silhouette only. Avoid glossy surfaces, noisy decals,
and filler props. Every asset keeps a closed 3D silhouette from all sides.

House scale, door offsets, collision radii, placement, and saved layout keys
belong to the planet, not the art. Do not reset saved layouts for an art-only
update.

Run `node --test tests/*.test.mjs`, then check the running planet on desktop and
mobile before publishing.
