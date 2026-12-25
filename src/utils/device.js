// Rendering budgets, chosen from a rough reading of the device.

export const QUALITY = {
  high: { dpr: [1, 2], segments: 96, stars: 9000, asteroids: 2600, dust: 700, multisampling: 4 },
  low: { dpr: [1, 1.5], segments: 48, stars: 4000, asteroids: 900, dust: 250, multisampling: 0 },
};

export function detectQuality() {
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = navigator.deviceMemory ?? 8;
  return touch || cores <= 4 || memory <= 4 ? 'low' : 'high';
}

export function hasWebGL2() {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}
