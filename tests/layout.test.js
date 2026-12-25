import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BODY_IDS, visualFor } from '../src/data/planets.js';
import { CameraDirector } from '../src/simulation/cameraDirector.js';
import { Simulation } from '../src/simulation/engine.js';
import { focusPose } from '../src/utils/cameraMath.js';
import { CAMERA, DEG } from '../src/utils/constants.js';
import { COVER, frameFor, freeView } from '../src/utils/layout.js';
import { length } from '../src/utils/vector.js';

const DATE = Date.UTC(2026, 11, 25);

/** Where the selected body's globe lands on screen, in pixels. */
function disc(director, id, width, height) {
  const frame = frameFor({ width, height, selected: true, hero: false, uiHidden: false });
  director.view = freeView(CAMERA.fov, height, frame);
  const { offset } = focusPose(director.describe(id), director.view);
  const focal = height / 2 / Math.tan((CAMERA.fov * DEG) / 2);
  return {
    x: width / 2 - frame.shift[0],
    y: height / 2 - frame.shift[1],
    r: focal * Math.tan(Math.asin(visualFor(id).radius / length(offset))),
  };
}

// Each screen with the rectangle the interface leaves uncovered there.
const SCREENS = [
  { name: 'desktop', width: 1440, height: 900, right: 1440 - COVER.side, top: 56, bottom: 900 - 140 },
  { name: 'small desktop', width: 1280, height: 720, right: 1280 - COVER.side, top: 56, bottom: 720 - 140 },
  { name: 'laptop', width: 1024, height: 768, right: 1024 - COVER.side, top: 56, bottom: 768 - 140 },
  { name: 'tablet', width: 820, height: 1180, right: 820 - COVER.side, top: 56, bottom: 1180 - 140 },
  // Upright phones: a bottom sheet (about 125 px tall, 154 px up) instead of a side card.
  { name: 'phone', width: 390, height: 844, right: 390, top: 56, bottom: 844 - 279 },
  { name: 'small phone', width: 360, height: 640, right: 360, top: 56, bottom: 640 - 279 },
  { name: 'phone sideways', width: 844, height: 390, right: 844 - COVER.shortSide, top: COVER.shortTop, bottom: 390 - COVER.shortBottom },
  { name: 'small phone sideways', width: 667, height: 375, right: 667 - COVER.shortSide, top: COVER.shortTop, bottom: 375 - COVER.shortBottom },
];

describe('interface layout', () => {
  const director = new CameraDirector(new Simulation(DATE));

  for (const screen of SCREENS) {
    it(`keeps the selected body clear of the interface on a ${screen.name}`, () => {
      for (const id of BODY_IDS) {
        const { x, y, r } = disc(director, id, screen.width, screen.height);
        const where = `${id}: centre ${x.toFixed(0)},${y.toFixed(0)} radius ${r.toFixed(0)}`;
        assert.ok(r > 30, `${where} is too small to see`);
        assert.ok(x - r >= 0 && x + r <= screen.right, where);
        assert.ok(y - r >= screen.top && y + r <= screen.bottom, where);
      }
    });
  }

  it('leaves the picture alone when the interface is hidden', () => {
    const frame = frameFor({ width: 1440, height: 900, selected: true, hero: false, uiHidden: true });
    assert.deepEqual(frame, { shift: [0, 0], width: 1440, height: 900 });
  });
});
