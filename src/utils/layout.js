// Which part of the screen the interface leaves free for the 3D view. Pure, so
// "the interface never covers the selected planet" can be tested without a browser.
import { DEG } from './constants.js';

/** Phones held sideways: too short to stack panels above and below the view. */
export const SHORT_QUERY = '(max-height: 500px) and (orientation: landscape)';
const isShort = (width, height) => height <= 500 && width > height;

/** Pixels taken by the interface. Keep in step with the classes on each component. */
export const COVER = {
  side: 364, // info panel: 22rem plus its margin
  shortSide: 320, // info panel on short screens: 19rem plus its margin
  shortTop: 48, // navigation bar
  shortBottom: 60, // single-row dock
};

/**
 * `shift` is how far to move the picture in pixels, as camera.setViewOffset
 * takes it (positive moves the subject left and up). `width` and `height` are
 * the free area the subject has to fit inside.
 */
export function frameFor({ width, height, selected, hero, uiHidden }) {
  const full = { shift: [0, 0], width, height };
  if (uiHidden) return full;

  const short = isShort(width, height);
  const sheet = width < 768 && !short;

  if (selected) {
    // Narrow upright screens use a bottom sheet, so the subject only moves up.
    if (sheet) return { ...full, shift: [0, height * 0.17] };
    if (short) {
      return {
        shift: [COVER.shortSide / 2, (COVER.shortBottom - COVER.shortTop) / 2],
        width: width - COVER.shortSide,
        height: height - COVER.shortTop - COVER.shortBottom,
        fill: 0.66,
      };
    }
    return { shift: [COVER.side / 2, 0], width: width - COVER.side, height };
  }

  if (hero) return { ...full, shift: sheet ? [0, -height * 0.1] : [-width * 0.14, 0] };
  return full;
}

/** The camera as the director should see it: only the free part of the screen. */
export function freeView(fov, screenHeight, frame) {
  const half = Math.tan((fov * DEG) / 2) * (frame.height / screenHeight);
  return { fov: (2 * Math.atan(half)) / DEG, aspect: frame.width / frame.height, fill: frame.fill };
}
