// The plan of the whole planet, written in latitude and longitude (degrees).
//
//   - the rose stands exactly on the north pole, under Polaris
//   - the six homes are spread over every side of the planet, each in its own region
//   - two roads run all the way around: the world road (east-west, past the four
//     cottages of the middle latitudes) and the pole road (rose - plaza - harbour coast -
//     south pole - back over the mountains to the rose); they cross at the plaza
//   - water shapes the land: the lighthouse has an island of its own in the harbour sea,
//     reached over a long bridge or by boat; a second sea lies behind the forest, a bay on
//     the far side, and rivers run down to them under the bridges of both roads
//
// Longitude 0 faces the opening camera and longitude grows to the right (east).
// Everything here is plain data so terrain, nature and layout agree with each other.
import { PLANET_RADIUS } from './world-scale.js?v=161';

const DEG = Math.PI / 180;
const unit = ([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Unit direction of a latitude and longitude. */
export function place(lat, lon) {
  const c = Math.cos(lat * DEG);
  return [c * Math.sin(lon * DEG), Math.sin(lat * DEG), c * Math.cos(lon * DEG)];
}

// Local east and north, matching the app's tangentBasis().
function basis(n) {
  const east = unit(cross(Math.abs(n[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], n));
  return { east, north: cross(n, east) };
}

/** Yaw that turns a prop standing at `from` towards `to`. */
export function yawTowards(from, to) {
  const { east, north } = basis(from);
  return Math.atan2(dot(to, east), dot(to, north));
}

/** Closed circle of `radius` world units around a direction (first point repeated at the end). */
export function circleAround(center, radius, segments = 24) {
  const r = radius / PLANET_RADIUS, { east, north } = basis(center);
  const ring = Array.from({ length: segments }, (_, i) => {
    const a = (i / segments) * Math.PI * 2;
    return unit([0, 1, 2].map((k) => center[k] * Math.cos(r)
      + (east[k] * Math.cos(a) + north[k] * Math.sin(a)) * Math.sin(r)));
  });
  return [...ring, ring[0].slice()];
}

// ---- Homes ----------------------------------------------------------------
// Each home faces the point of its street written in `faces`.
export const HOMES = Object.freeze({
  rodi: { at: place(45, -43), faces: place(30, -25) },      // meadow
  jarvis: { at: place(27, 61), faces: place(12, 49) },      // red canyon
  yul: { at: place(-11, -60), faces: place(-5, -40) },      // pine forest
  argos: { at: place(-33, 42.5), faces: place(-34.5, 24) }, // lighthouse on its island
  ludwig: { at: place(38, 166), faces: place(19, 170) },    // snow mountains
  anne: { at: place(-20, -143), faces: place(0, -148) },    // blossom meadow
});

export const PLAZA = Object.freeze({ at: place(13, -2), radius: 1.35 });
export const SPAWN = place(44, 0);               // on the road to the rose, who stands on the horizon

// ---- Regions --------------------------------------------------------------
// [region, center, reach in degrees]. Everything outside a reach is meadow.
export const REGIONS = Object.freeze([
  ['rose', place(90, 0), 17],
  ['canyon', place(27, 78), 34],
  ['forest', place(-4, -76), 33],
  ['forest', place(-34, -62), 20],
  ['snow', place(46, 166), 38],
  ['blossom', place(-20, -146), 34],
  ['volcano', place(-60, -44), 23],
  ['mushroom', place(-78, 110), 25],
]);

// ---- Water ----------------------------------------------------------------
// [center, radius in degrees]
export const SEAS = Object.freeze([
  [place(-20, 50), 28],            // harbour sea, in front and to the right
  [place(-22, 92), 28],
  [place(-10, 122), 13],
  [place(-53, 50), 22],            // south and west of the lighthouse, so it stands on an island
  [place(-57.5, 27.5), 13.4],
  [place(-34, 18.5), 8.5],
  [place(-37, -107), 22],          // western sea, below Anne's lookout
  [place(-57, -118), 12.5],
  [place(-45, 150), 17.5],           // the quiet bay on the far side
  [place(-14, -20), 7.2],          // pond in the crook of the forest lane
  [place(20, -112), 11],           // forest lake
  [place(28, 27), 7],              // spring pond above the stream
  [place(57, -76), 6.5],           // the windmill's pond
  [place(45, 119), 5],             // snow water
]);
export const ISLETS = Object.freeze([[place(-34, 39.5), 13.5], [place(-19, 80), 6.5], [place(-43, -100.5), 5.5]]);
// Streams: [points, half width in degrees]
export const STREAMS = Object.freeze([
  [[place(28, 27), place(19, 29), place(10, 27), place(0, 30), place(-10, 38)], 3.7],
  // The long river: from the windmill's pond through the forest lake to the western sea.
  [[place(57, -76), place(47, -86), place(38, -92), place(30, -103), place(20, -112)], 2.8],
  [[place(20, -112), place(8, -108), place(-4, -111), place(-14, -107), place(-26, -108)], 3.5],
  // Snow water, down the border of the mountains and the canyon to the harbour sea.
  [[place(45, 119), place(35, 122), place(27, 117), place(14, 119), place(4, 116), place(-8, 121)], 2.8],
  // From the pond under the harbour road, in full view of the plaza.
  [[place(-14, -20), place(-19, -9), place(-18, 3), place(-21, 14), place(-24, 25)], 3],
  // Straits that join the far bay to the seas on either side of it.
  [[place(-43, 150), place(-37, 131), place(-27, 113), place(-20, 100)], 3.4],
  [[place(-43, 150), place(-47, 172), place(-46, -163), place(-49, -144), place(-52, -122)], 3.2],
]);

// Where a street crosses a stream: [place, point the street runs towards, length]
export const BRIDGES = Object.freeze([
  [place(10, 27.3), place(11, 38), 2.0],
  [place(5.4, -109.2), place(7, -100), 1.9],
  [place(19.8, 118), place(19, 122), 1.8],
  [place(-18, 2.9), place(-28, 3), 1.7],
  [place(-46.3, -162.8), place(-54, -161), 1.7],
  [place(-34.5, 17), place(-34.5, 24), 2.6],     // out to the lighthouse
]);

// ---- Landmarks that belong to the scenery ----------------------------------
// [place, height, base radius] in world units
export const PEAKS = Object.freeze([
  // None stands straight behind the rose as the planet is first seen, so she keeps the sky to herself.
  [place(58, 150), 3.9, 1.85], [place(42, -167), 2, 1], [place(45, 135), 2.6, 1.4],
  [place(31, 137), 1.9, 1.05],
]);
export const MESAS = Object.freeze([
  [place(47, 80), 2.3, 1.0], [place(33, 90), 2.8, 1.05], [place(46, 60), 1.35, 0.8],
  [place(9, 90), 1.6, 0.6], [place(37, 106), 1.6, 0.85],
]);
// The rose's planet in "The Little Prince" has three volcanoes, two awake and
// one asleep, and baobabs that must not be left to grow.
export const VOLCANOES = Object.freeze([
  { at: place(-55, -42), height: 2.5, radius: 1.75, awake: true },
  { at: place(-69.5, -77), height: 1.5, radius: 1.05, awake: true },
  { at: place(-46, -70), height: 1.2, radius: 0.95, awake: false },
]);
export const BAOBABS = Object.freeze([
  [place(-9, 152), 2.3], [place(-24, 160), 1.6], [place(-2, 137), 1.3],
]);
export const WINDMILL = Object.freeze({ at: place(62, -52), faces: place(40, -14) });

// ---- Places from the story ---------------------------------------------------
// In "별의 공명자들" the six follow Polaris through a gate and settle on this
// planet. The gate stands at the south pole, so the way from it leads north to
// the star; every region then keeps one thing its resident brought along.
// `room` is the ground a place takes, `reach` how near its story can be opened.
export const STORY_PLACES = Object.freeze({
  gate: { at: place(-84, -90), faces: place(-72, -146), room: 1.5, reach: 1.9 },
  machine: { at: place(5, 75.5), faces: place(16, 72), room: 0.80, reach: 1.9 },       // canyon
  crystals: { at: place(-1, -75), faces: place(9, -74), room: 0.70, reach: 1.9 },    // forest
  moonstone: { at: place(29, -177), faces: place(17, -178), room: 0.70, reach: 1.9 }, // snow
  avenue: { at: place(1, -140), faces: place(1, -131), room: 0, reach: 1.3 },        // blossom
  fork: { at: PLAZA.at, faces: SPAWN, room: 0, reach: 1.3 },
  rose: { at: place(90, 0), faces: SPAWN, room: 0, reach: 1.5 },
});
/** Smaller crystals around the large ones: [place, size]. */
export const CRYSTALS = Object.freeze([
  [place(-13, -82), 0.52], [place(-22, -70), 0.62], [place(-8, -94), 0.46], [place(-32, -54), 0.55],
]);
/** Anne's white road: blossom trees set in two rows along the world road, open in front of her door. */
export const AVENUE = Object.freeze([
  place(13, -158), place(8, -141.5), place(8, -135), place(-3.5, -155), place(-6, -139), place(-6, -133), place(-4.5, -127),
]);
/** Seven gold stars in the paving of the rose road, one for each star of the Dipper. */
export const ROAD_STARS = Object.freeze([[24, -1], [32, -1], [40, -0.8], [48, -0.1], [56, 0.5], [64, 1], [72, 0.7]].map(([lat, lon]) => place(lat, lon)));

// ---- Roads ----------------------------------------------------------------
const plazaEdge = (towards) => {
  const { east, north } = basis(PLAZA.at), r = PLAZA.radius / PLANET_RADIUS;
  const x = dot(towards, east), y = dot(towards, north), l = Math.hypot(x, y);
  return unit([0, 1, 2].map((k) => PLAZA.at[k] * Math.cos(r) + (east[k] * x + north[k] * y) / l * Math.sin(r)));
};
const WORLD_ROAD = [
  plazaEdge(place(12, 24)), place(11, 16), place(10, 27), place(11, 38), place(12, 50), place(12.5, 63), place(16, 77),
  place(20, 90), place(22, 106), place(19, 122), place(16, 138), place(17, 154), place(19, 170),
  place(15, -174), place(6, -160), place(1, -146), place(1, -131), place(4, -116), place(7, -100),
  place(9, -82), place(10, -64), place(11, -46), place(12, -28), plazaEdge(place(12, -28)),
];
// Both roads stop a few steps short of the rose: she grows in open grass.
const ROSE_ROAD = [place(83.5, 0), place(78, 0.4), place(66, 1), place(50, 0), place(36, -1), plazaEdge(place(40, -1))];
const SOUTH_ROAD = [
  plazaEdge(place(-10, 0)), place(-6, 0), place(-19, 3), place(-32, 3), place(-46, -1), place(-60, -4),
  place(-74, -18), place(-84, -90), place(-72, -146), place(-56, -160), place(-38, -164),
  place(-20, -166), place(-6, -164), place(6, -160),
];
const NORTH_PASS = [place(15, -174), place(24, -165), place(36, -154), place(48, -143), place(61, -138), place(72, -155), place(79, 180), place(83.5, 180)];

const street = (type, id, n, districtId = 'core') => [
  { kind: 'path', type, id, districtId, n },
  { kind: 'path', type: type === 'road' ? 'streetEdge' : 'laneEdge', n },
];

/** Every street as [type, points], for keeping scenery off them. */
export const STREETS = Object.freeze([
  ['road', WORLD_ROAD], ['road', ROSE_ROAD], ['road', SOUTH_ROAD], ['road', NORTH_PASS],
  ['lane', [place(50, 0), place(41, -13), place(30, -22), place(19, -27), place(12, -28)]],     // past Rodi's meadow
  ['lane', [place(10, -52), place(3, -43), place(-6, -39), place(-17, -39), place(-27, -33), place(-32, -18), place(-32, 3)]],   // forest lane
  ['lane', [place(-33, 2.5), place(-34.3, 10), place(-34.5, 17), place(-34.5, 24), place(-34, 28)]],   // over the sea to the lighthouse
]);

// ---- Harbour ---------------------------------------------------------------
export const HARBOUR = Object.freeze({
  // The boat waits at the canyon pier, a short walk from the plaza, and crosses to the lighthouse.
  pier: [place(9, 57), place(2, 57), place(-5, 57)],
  boat: place(-9, 52),
  mooring: place(-9.5, 64),                        // open water beside the pier end
  farPier: [place(-24.5, 37.5), place(-19.5, 35), place(-14.5, 32.5)],
  farMooring: place(-12, 38.5),
});

// How each home looks; the house models themselves are chosen by owner.
const HOME_LOOKS = {
  rodi: { type: 'cottage', scale: 0.66, wall: 0xead8b3, roof: 0x364052 },
  jarvis: { type: 'cottage', scale: 0.65, wall: 0xeecfa6, roof: 0xaa5539 },
  yul: { type: 'cottage', scale: 0.65, wall: 0xd4d5b1, roof: 0x41776c },
  ludwig: { type: 'cottage', scale: 0.65, wall: 0xe4cba8, roof: 0x454e70 },
  anne: { type: 'cottage', scale: 0.65, wall: 0xe6eee5, roof: 0x3e785b },
  argos: { type: 'lighthouse', scale: 0.76 },
};

/** The whole layout as editable entries, ground first. */
export function composePlanet() {
  const prop = (type, at, extra = {}) => ({ type, n: at, yaw: 0, scale: 1, ...extra });
  const homes = Object.entries(HOMES).map(([ownerKey, home]) => ({
    ...HOME_LOOKS[ownerKey], ownerKey, n: home.at, yaw: yawTowards(home.at, home.faces),
  }));
  const [world, rose, south, pass, meadowLane, forestLane, islandLane] = STREETS.map(([, n]) => n);
  return [
    { kind: 'path', type: 'seaRing', n: [place(-24, 61), place(-20, 97)] },
    ...street('road', 'planet.world-road', world),
    ...street('road', 'planet.rose-road', rose, 'rose'),
    ...street('road', 'planet.south-road', south),
    ...street('road', 'planet.north-pass', pass, 'ludwig'),
    ...street('lane', 'rodi.meadow-lane', meadowLane, 'rodi'),
    ...street('lane', 'yul.forest-lane', forestLane, 'yul'),
    ...street('lane', 'argos.island-lane', islandLane, 'argos'),
    { kind: 'path', type: 'road', id: 'core.promenade', districtId: 'core', n: circleAround(PLAZA.at, PLAZA.radius, 40) },
    { kind: 'path', type: 'streetEdge', id: 'core.plaza-edge', districtId: 'core', n: circleAround(PLAZA.at, PLAZA.radius, 40) },
    { kind: 'path', type: 'deck', id: 'jarvis.pier', districtId: 'jarvis', n: HARBOUR.pier },
    { kind: 'path', type: 'deck', id: 'argos.pier', districtId: 'argos', n: HARBOUR.farPier },
    prop('opsBeacon', PLAZA.at, { scale: 0.68 }),
    ...homes,
    prop('resultBoard', place(25.5, 10.5), { yaw: yawTowards(place(25.5, 10.5), PLAZA.at), scale: 0.62 }),
    prop('streetLamp', place(21, -9), { scale: 0.84 }),
    prop('streetLamp', place(4, 7), { scale: 0.84 }),
    prop('streetLamp', place(12, 180), { scale: 0.84 }),
    prop('streetLamp', place(5, -132), { scale: 0.84 }),
    prop('civicPavilion', place(38, 13), { yaw: yawTowards(place(38, 13), place(37, 0)), scale: 0.5 }),
    prop('harborShelter', place(12, -127), { yaw: yawTowards(place(12, -127), place(19, -113)), scale: 0.5 }),
    prop('islandMooring', HARBOUR.pier[2], { yaw: yawTowards(HARBOUR.pier[2], HARBOUR.pier[1]), scale: 0.8 }),
    prop('islandMooring', HARBOUR.farPier[2], { yaw: yawTowards(HARBOUR.farPier[2], HARBOUR.farPier[1]), scale: 0.8 }),
    prop('fishingBoat', HARBOUR.boat, { color: 0x6b9fbd, yaw: 1.2, scale: 1.3 }),
    prop('harborBuoy', place(-7, 45), { scale: 0.9 }),
    prop('channelBeacon', place(-43, 68), { color: 0xe5b94f, scale: 0.96 }),
    prop('cargoFerry', place(-16, 103), { color: 0xd98267, yaw: 1.7, scale: 0.9 }),
    prop('windLookout', place(-36, -140), { yaw: yawTowards(place(-36, -140), place(-38, -108)) }),
  ];
}
