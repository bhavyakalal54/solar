import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BODY_IDS, PLANETS, SUN } from '../src/data/planets.js';
import { CameraDirector } from '../src/simulation/cameraDirector.js';
import { Simulation } from '../src/simulation/engine.js';
import { blendOffset, focusPose, homePose } from '../src/utils/cameraMath.js';
import { DEG } from '../src/utils/constants.js';
import { add, dot, length, normalize, scale, sub } from '../src/utils/vector.js';

const DATE = Date.UTC(2026, 11, 25);
const view = { fov: 45, aspect: 16 / 9 };

function setup() {
  const sim = new Simulation(DATE);
  const director = new CameraDirector(sim);
  director.view = view;
  return { sim, director, pose: homePose(view) };
}

/** Runs frames and returns the last pose and the largest single-frame camera move. */
function run(director, sim, pose, seconds, daysPerSecond = 0) {
  let current = pose;
  let largest = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    sim.advance(1 / 60, daysPerSecond);
    const next = director.update(1 / 60, current);
    largest = Math.max(largest, length(sub(add(next.target, next.offset), add(current.target, current.offset))));
    assert.ok([...next.target, ...next.offset].every(Number.isFinite));
    assert.ok(length(add(next.target, next.offset)) > SUN.radius, 'camera entered the Sun');
    current = next;
  }
  return { pose: current, largest };
}

describe('camera framing', () => {
  it('blends exactly from one offset to the other', () => {
    const from = [10, 5, 0];
    const to = [-2, 1, 3];
    assert.ok(length(sub(blendOffset(from, to, 0, 8), from)) < 1e-9);
    assert.ok(length(sub(blendOffset(from, to, 1, 8), to)) < 1e-9);
  });

  it('views every planet from its sunlit side', () => {
    const { director } = setup();
    for (const planet of PLANETS) {
      const body = director.describe(planet.id);
      const { offset } = focusPose(body, view);
      assert.ok(dot(normalize(offset), normalize(scale(body.position, -1))) > 0.3, planet.id);
    }
  });

  it('never looks at Saturn’s rings edge-on, at any point in its year', () => {
    const { sim, director } = setup();
    for (let year = 2000; year <= 2030; year += 1) {
      sim.setDate(Date.UTC(year, 3, 1));
      const body = director.describe('saturn');
      const { offset } = focusPose(body, view);
      const sunSide = Math.sign(dot(normalize(scale(body.position, -1)), body.ringAxis)) || 1;
      assert.ok(dot(normalize(offset), body.ringAxis) * sunSide > Math.sin(20 * DEG), `year ${year}`);
    }
  });
});

describe('camera director', () => {
  it('flies smoothly to every body and then stays with it', () => {
    const { sim, director } = setup();
    let pose = homePose(view);
    for (const id of BODY_IDS) {
      director.focus(id, pose);
      const flight = run(director, sim, pose, 4, 5);
      // At 60 fps no frame should cover more than a small part of the journey.
      assert.ok(flight.largest < 5, `${id} jumped ${flight.largest.toFixed(2)}`);
      assert.equal(director.followId, id);
      const after = run(director, sim, flight.pose, 1, 5);
      assert.ok(length(sub(after.pose.target, sim.get(id).position)) < 1e-6);
      assert.ok(Math.abs(length(after.pose.offset) - length(flight.pose.offset)) < 1e-6);
      pose = after.pose;
    }
  });

  it('keeps its distance from Mercury while the orbit carries it past the Sun', () => {
    const { sim, director, pose } = setup();
    director.focus('mercury', pose);
    let current = run(director, sim, pose, 4).pose;
    const distance = length(current.offset);
    // Fast enough that the camera no longer swings round with the planet.
    for (let step = 0; step < 6; step += 1) {
      current = run(director, sim, current, 3, 30).pose;
      assert.ok(Math.abs(length(current.offset) - distance) < 1e-6, `drifted to ${length(current.offset).toFixed(3)}`);
    }
  });

  it('lets the user take over mid-flight without losing the target', () => {
    const { sim, director, pose } = setup();
    director.focus('jupiter', pose);
    const half = run(director, sim, pose, 1);
    director.interrupt();
    const chosen = [0, 0, 20];
    let next = director.update(1 / 60, { target: half.pose.target, offset: chosen });
    assert.deepEqual(next.offset, chosen);
    next = run(director, sim, next, 4).pose;
    assert.ok(length(sub(next.target, sim.get('jupiter').position)) < 1e-6);
  });

  it('ends the tour as soon as the user picks a destination', () => {
    for (const leave of [(d, p) => d.focus('saturn', p), (d, p) => d.home(p), (d, p) => d.overview(p)]) {
      const { sim, director, pose } = setup();
      const visited = [];
      director.onTourStep = (id) => visited.push(id);
      director.startTour(pose);
      const { pose: midway } = run(director, sim, pose, 2);
      leave(director, midway);
      run(director, sim, midway, 30);
      assert.equal(director.tour, null);
      assert.deepEqual(visited, [BODY_IDS[0]]);
    }
  });

  it('opens with Earth clear of the Sun, whatever the time of year', () => {
    const { sim, director } = setup();
    for (let month = 0; month < 12; month += 1) {
      sim.setDate(Date.UTC(2027, month, 1));
      for (const aspect of [16 / 9, 390 / 844]) {
        director.view = { fov: 45, aspect };
        const eye = homePose(director.view, director.homeAzimuth()).offset;
        const toEarth = sub(sim.get('earth').position, eye);
        const toSun = scale(eye, -1);
        const apart = Math.acos(dot(normalize(toEarth), normalize(toSun)));
        const sunSize = Math.asin(SUN.radius / length(toSun));
        const halfWidth = Math.atan(Math.tan(22.5 * DEG) * aspect);
        assert.ok(apart > sunSize * 1.5, `month ${month}: Earth is behind the Sun`);
        assert.ok(apart < halfWidth, `month ${month}: Earth is out of frame at aspect ${aspect.toFixed(2)}`);
      }
    }
  });

  it('tours all nine bodies and returns to the overview', () => {
    const { sim, director, pose } = setup();
    const visited = [];
    director.onTourStep = (id) => visited.push(id);
    director.startTour(pose);
    run(director, sim, pose, 9 * 13, 1);
    assert.deepEqual(visited, [...BODY_IDS, null]);
    assert.equal(director.tour, null);
    assert.equal(director.followId, null);
  });
});
