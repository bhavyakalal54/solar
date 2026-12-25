import { useEffect } from 'react';
import { textureStore } from '../../three/textureStore.js';

const EARTH_SLOTS = {
  uDay: 'earthDay',
  uNight: 'earthNight',
  uClouds: 'earthClouds',
  uNormalMap: 'earthNormal',
  uSpecular: 'earthSpecular',
};

/** Keeps a body's material pointed at the latest version of each of its textures. */
export function useBodyTextures(material, body) {
  useEffect(() => {
    const isEarth = Boolean(body.look?.earth);
    const slots = isEarth
      ? EARTH_SLOTS
      : { uMap: body.look?.map ?? body.map, uNormalMap: body.look?.normal ?? body.normal, uRingMap: body.rings?.map };

    const unbind = Object.entries(slots)
      .filter(([, key]) => key)
      .map(([uniform, key]) =>
        textureStore.bind(key, (texture) => {
          material.uniforms[uniform].value = texture;
        }),
      );

    // Bundled relief and ocean maps line up with the bundled colour maps only.
    if (textureStore.isReplaced(isEarth ? 'earthDay' : slots.uMap)) {
      material.uniforms.uNormalStrength.value = 0;
      if (isEarth) material.uniforms.uSpecFromDay.value = 1;
    }
    return () => unbind.forEach((off) => off());
  }, [material, body]);
}
