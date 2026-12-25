// Pure camera framing and interpolation. A "pose" is { target, offset }, where
// the camera sits at target + offset and looks at target.
import { DEG } from './constants.js';
import { add, cross, dot, length, lerp, normalize, rotateAround, scale, sub } from './vector.js';

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Distance at which a sphere fills `fill` of the narrower viewport dimension. */
export function fitDistance(radius, { fov, aspect }, fill) {
  const vertical = (fov * DEG) / 2;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal) * fill);
}

export function offsetFromAngles(azimuth, elevation, distance) {
  const flat = Math.cos(elevation) * distance;
  return [Math.sin(azimuth) * flat, Math.sin(elevation) * distance, Math.cos(azimuth) * flat];
}

export function anglesFromOffset(offset) {
  const distance = length(offset);
  return {
    distance,
    azimuth: Math.atan2(offset[0], offset[2]),
    elevation: Math.asin(Math.max(-1, Math.min(1, offset[1] / (distance || 1)))),
  };
}

const VIEW_ANGLES = {
  // [swing away from the Sun line, elevation] in degrees: enough night side to show depth.
  default: [38, 14],
  mercury: [66, 14],
  earth: [58, 14],
  mars: [34, 16],
  saturn: [32, 20],
  uranus: [40, 18],
};

/** A flattering three-quarter view of a body, lit from the side. */
export function focusPose({ id, position, radius, ringAxis, away }, view) {
  const portrait = view.aspect < 0.9;
  if (id === 'sun') {
    return { target: [...position], offset: offsetFromAngles(0.7, 0.2, fitDistance(radius, view, portrait ? 0.62 : 0.52)) };
  }

  const [swing, elevation] = VIEW_ANGLES[id] ?? VIEW_ANGLES.default;
  const toSun = normalize(scale(position, -1));
  let direction = rotateAround(toSun, [0, 1, 0], swing * DEG);
  direction = normalize([direction[0], direction[1] + Math.tan(elevation * DEG), direction[2]]);

  if (away && dot(direction, away) < 0.2) {
    // A moon: never stand between it and its planet, or the planet fills the view.
    direction = normalize(add(sub(direction, scale(away, dot(direction, away))), scale(away, 0.35)));
  }

  if (ringAxis) {
    // Look down on the sunlit face of the rings, never edge-on.
    const face = scale(ringAxis, dot(toSun, ringAxis) >= 0 ? 1 : -1);
    const minimum = 24 * DEG;
    const height = dot(direction, face);
    if (height < Math.sin(minimum)) {
      const inPlane = normalize(sub(direction, scale(face, height)));
      direction = normalize(add(scale(inPlane, Math.cos(minimum)), scale(face, Math.sin(minimum))));
    }
  }

  // `view.fill` lets a cramped layout ask for a larger subject.
  const fill = ringAxis ? 0.74 : (view.fill ?? (portrait ? 0.68 : 0.5));
  return { target: [...position], offset: scale(direction, fitDistance(radius, view, fill)) };
}

/** The default "hero" composition: the Sun with the inner system around it. */
export function homePose(view, azimuth = 32 * DEG) {
  const distance = view.aspect < 0.9 ? 150 : 98;
  return { target: [0, 0, 0], offset: offsetFromAngles(azimuth, 19 * DEG, distance) };
}

/** Every orbit in frame. */
export function overviewPose(view) {
  const distance = Math.min(470, Math.max(190, fitDistance(100, view, 0.98)));
  return { target: [0, 0, 0], offset: offsetFromAngles(18 * DEG, 44 * DEG, distance) };
}

export function introPose(view, azimuth = 32 * DEG) {
  const { distance } = anglesFromOffset(homePose(view, azimuth).offset);
  return { target: [0, 0, 0], offset: offsetFromAngles(azimuth - 74 * DEG, 52 * DEG, Math.min(460, distance * 3.6)) };
}

function slerpDirection(a, b, t) {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (angle < 1e-4) return normalize(lerp(a, b, t));
  let axis = cross(a, b);
  if (length(axis) < 1e-6) axis = cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  return rotateAround(a, normalize(axis), angle * t);
}

/**
 * Blends two camera offsets: direction along an arc, distance geometrically (so
 * zooming feels even), plus `lift` extra distance at mid-flight.
 */
export function blendOffset(from, to, t, lift = 0) {
  const fromLength = Math.max(length(from), 1e-3);
  const toLength = Math.max(length(to), 1e-3);
  const distance = fromLength * (toLength / fromLength) ** t + lift * Math.sin(Math.PI * t);
  return scale(slerpDirection(normalize(from), normalize(to), t), distance);
}

/** Pushes the camera out if a flight would take it inside the Sun. */
export function keepClear({ target, offset }, radius) {
  const position = add(target, offset);
  const distance = length(position);
  if (distance >= radius) return { target, offset };
  const safe = distance > 1e-6 ? scale(position, radius / distance) : [0, radius, 0];
  return { target, offset: sub(safe, target) };
}

/**
 * Keeps the camera out of the Sun without changing its distance to the subject:
 * the view swings round, away from the Sun, just far enough. Used while
 * following a body, where a push would slowly drag the camera onto it.
 */
export function swingClear({ target, offset }, radius) {
  if (length(add(target, offset)) >= radius) return { target, offset };
  const reach = length(target);
  const distance = length(offset);
  // Too near the centre for any direction to work: push out instead.
  if (reach < 1e-6 || distance < 1e-6 || reach + distance <= radius) return keepClear({ target, offset }, radius);
  const outward = scale(target, 1 / reach);
  const direction = scale(offset, 1 / distance);
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  const widest = Math.acos(clamp((radius ** 2 - reach ** 2 - distance ** 2) / (2 * reach * distance)));
  const current = Math.acos(clamp(dot(outward, direction)));
  return { target, offset: scale(slerpDirection(outward, direction, widest / current), distance) };
}
