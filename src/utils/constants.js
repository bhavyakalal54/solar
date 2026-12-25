export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export const DAY_MS = 86_400_000;
export const J2000_JD = 2451545;
export const UNIX_EPOCH_JD = 2440587.5;

/** The JPL orbital elements used here are fitted for 1800–2050. */
export const SIM_RANGE = { min: Date.UTC(1800, 0, 1), max: Date.UTC(2050, 11, 31) };

export const CAMERA = { fov: 45, near: 0.25, far: 4000, maxDistance: 520 };

export const ASTEROID_BELT = { inner: 32, outer: 36.5, height: 0.9, periodDays: 1680 };

/** A pointer that moved further than this between press and release was a drag, not a click. */
export const CLICK_SLOP_PX = 6;
