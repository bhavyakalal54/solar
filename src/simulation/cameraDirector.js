// Decides where the camera goes: flights between bodies, following a moving
// body, the cinematic drift and the guided tour. Renderer independent: it takes
// the current pose each frame and returns the next one.
import { BODY_IDS, SUN, frameRadius, visualFor } from '../data/planets.js';
import {
  anglesFromOffset,
  blendOffset,
  easeInOutCubic,
  focusPose,
  homePose,
  introPose,
  keepClear,
  offsetFromAngles,
  overviewPose,
  swingClear,
} from '../utils/cameraMath.js';
import { DEG, TAU } from '../utils/constants.js';
import { add, length, lerp, normalize, quatRotate, rotateAround, sub } from '../utils/vector.js';

const TOUR_DWELL_SECONDS = 8;
// How far round from Earth the opening view stands.
const HOME_LEAD = 70 * DEG;

export class CameraDirector {
  constructor(simulation) {
    this.simulation = simulation;
    this.view = { fov: 45, aspect: 16 / 9 };
    this.transition = null;
    this.followId = null;
    this.anchor = null;
    this.tour = null;
    this.cinematic = false;
    this.reducedMotion = false;
    this.pending = { zoom: 1, azimuth: 0, elevation: 0 };
    this.onTourStep = () => {};
  }

  describe(id) {
    const visual = visualFor(id);
    const body = this.simulation.get(id);
    return {
      id,
      position: body.position,
      radius: frameRadius(visual),
      ringAxis: visual.rings ? quatRotate(body.tilt, [0, 1, 0]) : null,
      away: visual.parentId ? normalize(sub(body.position, this.simulation.get(visual.parentId).position)) : null,
    };
  }

  /** How close the user may zoom to whatever is being watched. */
  get minDistance() {
    if (this.transition) return 0.3;
    if (!this.followId) return SUN.radius * 1.35;
    const { radius } = visualFor(this.followId);
    return Math.max(radius * 1.45, radius + 0.32);
  }

  get destinationId() {
    return this.transition ? this.transition.followId : this.followId;
  }

  begin(from, destination, followId, duration) {
    const to = destination();
    const travel = length(sub(to.target, from.target));
    this.transition = {
      from,
      destination,
      followId,
      elapsed: 0,
      duration: this.reducedMotion ? 0.01 : (duration ?? Math.min(3.4, 1.7 + Math.log1p(travel) * 0.36)),
      lift: travel * 0.28,
      userOwnsOffset: false,
    };
    this.followId = null;
    this.anchor = null;
  }

  // focus, home and overview are the user choosing where to go, so they end a
  // guided tour. The tour itself flies with flyTo.
  focus(id, pose) {
    if (!visualFor(id)) return;
    this.tour = null;
    this.flyTo(id, pose);
  }

  flyTo(id, pose) {
    this.begin(pose, () => focusPose(this.describe(id), this.view), id);
  }

  /** Bearing that puts Earth in the foreground, about half lit, beside the Sun. */
  homeAzimuth() {
    const [x, , z] = this.simulation.get('earth').position;
    return Math.atan2(x, z) - HOME_LEAD;
  }

  home(pose) {
    this.tour = null;
    this.begin(pose, () => homePose(this.view, this.homeAzimuth()), null);
  }

  overview(pose) {
    this.tour = null;
    this.begin(pose, () => overviewPose(this.view), null);
  }

  /** The far point the opening flight starts from. */
  introStart() {
    return introPose(this.view, this.homeAzimuth());
  }

  intro() {
    const start = this.introStart();
    this.tour = null;
    this.begin(start, () => homePose(this.view, this.homeAzimuth()), null, 5.5);
    return start;
  }

  startTour(pose) {
    this.tour = { index: 0, waited: 0 };
    this.flyTo(BODY_IDS[0], pose);
    this.onTourStep(BODY_IDS[0]);
  }

  stopTour() {
    this.tour = null;
  }

  /** The user grabbed the camera: hand over the angle, keep easing onto the body. */
  interrupt() {
    this.tour = null;
    if (this.transition) this.transition.userOwnsOffset = true;
  }

  zoomBy(factor) {
    this.pending.zoom *= factor;
  }

  rotateBy(azimuthDeg, elevationDeg) {
    this.pending.azimuth += azimuthDeg * DEG;
    this.pending.elevation += elevationDeg * DEG;
  }

  update(dt, pose) {
    if (this.transition) return this.updateTransition(dt, pose);

    let { target, offset } = pose;
    if (this.followId) {
      const body = this.simulation.get(this.followId);
      const delta = sub(body.position, this.anchor);
      // Swing the camera around with the orbit so the lighting on the body holds steady.
      const before = Math.atan2(-this.anchor[2], this.anchor[0]);
      const after = Math.atan2(-body.position[2], body.position[0]);
      const turn = ((((after - before + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      this.anchor = [...body.position];
      target = add(target, delta);
      if (this.followId !== SUN.id && Math.abs(turn) < 0.25 * dt) offset = rotateAround(offset, [0, 1, 0], turn);
    }

    if (this.tour) this.updateTour(dt, { target, offset });

    const drifting = (this.tour || this.cinematic) && !this.reducedMotion;
    if (drifting) offset = rotateAround(offset, [0, 1, 0], (this.tour ? 0.085 : 0.045) * dt);

    offset = this.applyPending(offset);
    return swingClear({ target, offset }, SUN.radius * 1.05);
  }

  applyPending(offset) {
    const { zoom, azimuth, elevation } = this.pending;
    if (zoom === 1 && azimuth === 0 && elevation === 0) return offset;
    const angles = anglesFromOffset(offset);
    this.pending = { zoom: 1, azimuth: 0, elevation: 0 };
    return offsetFromAngles(
      angles.azimuth + azimuth,
      Math.max(-85 * DEG, Math.min(85 * DEG, angles.elevation + elevation)),
      Math.max(this.minDistance, Math.min(520, angles.distance * zoom)),
    );
  }

  updateTransition(dt, pose) {
    const flight = this.transition;
    flight.elapsed += dt;
    const progress = Math.min(1, flight.elapsed / flight.duration);
    const eased = easeInOutCubic(progress);
    // A flight must end somewhere the camera can stay, so clear the Sun now.
    const wanted = flight.destination();
    const destination = flight.followId && flight.followId !== SUN.id ? swingClear(wanted, SUN.radius * 1.05) : wanted;

    const target = lerp(flight.from.target, destination.target, eased);
    let offset;
    if (flight.userOwnsOffset) {
      offset = this.applyPending(pose.offset);
    } else {
      offset = blendOffset(flight.from.offset, destination.offset, eased, flight.lift);
      this.pending = { zoom: 1, azimuth: 0, elevation: 0 };
    }

    if (progress >= 1) {
      this.transition = null;
      this.followId = flight.followId;
      this.anchor = flight.followId ? [...this.simulation.get(flight.followId).position] : null;
    }
    // While focusing the Sun itself the target is its centre, so no push is needed.
    return flight.followId === SUN.id ? { target, offset } : keepClear({ target, offset }, SUN.radius * 1.05);
  }

  updateTour(dt, pose) {
    this.tour.waited += dt;
    if (this.tour.waited < TOUR_DWELL_SECONDS) return;
    const index = this.tour.index + 1;
    if (index >= BODY_IDS.length) {
      this.tour = null;
      this.overview(pose);
      this.onTourStep(null);
      return;
    }
    this.tour = { index, waited: 0 };
    this.flyTo(BODY_IDS[index], pose);
    this.onTourStep(BODY_IDS[index]);
  }
}
