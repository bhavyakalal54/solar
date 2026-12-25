// Loads every texture once, reports progress, substitutes a painted stand-in for
// anything that fails, and swaps in full-resolution files when asked.
import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';
import { TEXTURES, isRingTexture, texturePath } from '../data/textures.js';
import { assetUrl } from '../utils/assets.js';

const loader = new TextureLoader();
const textures = new Map();
const listeners = new Map();
const upgraded = new Set();
const failed = new Set();
let replacements = {};
let preloading = null;
let report = () => {};

/** A file named in textures/manifest.json takes the place of the bundled one. */
const sources = (key) =>
  replacements[key] ? { file: replacements[key], small: null } : { file: TEXTURES[key].file, small: TEXTURES[key].small };

function configure(texture, key) {
  texture.colorSpace = TEXTURES[key].srgb ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  if (!isRingTexture(key)) texture.wrapS = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function standIn(key) {
  const [from, to] = TEXTURES[key].fallback;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, isRingTexture(key) ? 512 : 0, isRingTexture(key) ? 0 : 256);
  for (let i = 0; i <= 8; i += 1) gradient.addColorStop(i / 8, i % 2 ? to : from);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  if (!isRingTexture(key) && !key.endsWith('Normal') && from !== '#000000') {
    for (let i = 0; i < 900; i += 1) {
      context.fillStyle = i % 2 ? `${to}55` : `${from}66`;
      context.beginPath();
      context.arc(Math.random() * 512, Math.random() * 256, 1 + Math.random() ** 3 * 14, 0, Math.PI * 2);
      context.fill();
    }
  }
  return configure(new CanvasTexture(canvas), key);
}

const load = async (key, file) => configure(await loader.loadAsync(assetUrl(texturePath(file))), key);

function publish(key, texture) {
  const previous = textures.get(key);
  textures.set(key, texture);
  listeners.get(key)?.forEach((listener) => listener(texture));
  previous?.dispose();
}

async function loadReplacements() {
  try {
    const response = await fetch(assetUrl('textures/manifest.json'));
    replacements = (await response.json()).textures ?? {};
  } catch {
    replacements = {};
  }
}

async function preloadAll() {
  await loadReplacements();
  const keys = Object.keys(TEXTURES);
  let loaded = 0;
  report({ loaded, total: keys.length, failed: [] });
  await Promise.all(
    keys.map(async (key) => {
      const { file, small } = sources(key);
      try {
        publish(key, await load(key, small ?? file));
      } catch {
        failed.add(key);
        publish(key, standIn(key));
      }
      if (!small) upgraded.add(key);
      loaded += 1;
      report({ loaded, total: keys.length, failed: [...failed] });
    }),
  );
}

export const textureStore = {
  preload(onProgress) {
    report = onProgress;
    preloading ??= preloadAll();
    return preloading;
  },

  /** Calls `apply` with the texture now and whenever it changes. Returns an unsubscribe. */
  bind(key, apply) {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(apply);
    if (textures.has(key)) apply(textures.get(key));
    return () => listeners.get(key).delete(apply);
  },

  upgrade(keys) {
    for (const key of keys) {
      if (upgraded.has(key) || failed.has(key)) continue;
      upgraded.add(key);
      load(key, sources(key).file)
        .then((texture) => publish(key, texture))
        .catch(() => upgraded.delete(key)); // keep the small version and try again later
    }
  },

  isReplaced: (key) => Boolean(replacements[key]),
};
