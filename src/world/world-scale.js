// Walking speeds, prop footprints and paths were tuned on a planet of radius
// 7.47 and are written as angles of that sphere. `rad` turns such an angle into
// the same ground distance on the planet we draw, so PLANET_RADIUS is the one
// number to change to make the planet smaller or larger.

export const LEGACY_RADIUS = 7.47;
export const PLANET_RADIUS = 8.2;
export const WORLD_SCALE = PLANET_RADIUS / LEGACY_RADIUS;

/** Convert an angle tuned on the old radius to the same ground distance now. */
export const rad = (legacyRadians) => legacyRadians / WORLD_SCALE;
