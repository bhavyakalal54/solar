// Star and dust points, and orbit paths with a fading trail behind each planet.

const pointsVertexShader = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform float uTwinkle;
varying vec3 vColour;

void main() {
  float shimmer = 1.0 + uTwinkle * 0.2 * sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 40.0);
  vColour = aColor * shimmer;
  gl_PointSize = aSize * uPixelRatio;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const pointsFragmentShader = /* glsl */ `
varying vec3 vColour;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float soft = exp(-d * d * 4.0) * (1.0 - smoothstep(0.8, 1.0, d));
  gl_FragColor = vec4(vColour * soft, 1.0);
  #include <colorspace_fragment>
}
`;

const orbitVertexShader = /* glsl */ `
attribute float aAnomaly;
uniform float uHead;
uniform float uBase;
uniform float uTrail;
uniform vec3 uPlanet;
uniform float uClear;
varying float vAlpha;

void main() {
  vAlpha = uBase + uTrail * pow(1.0 - fract(uHead - aAnomaly), 4.0);
  vec4 world = modelMatrix * vec4(position, 1.0);
  // Keep the line from cutting across the planet being looked at.
  if (uClear > 0.0) vAlpha *= smoothstep(uClear * 1.6, uClear * 6.0, distance(world.xyz, uPlanet));
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const orbitFragmentShader = /* glsl */ `
uniform vec3 uColour;
uniform float uHighlight;
varying float vAlpha;

void main() {
  gl_FragColor = vec4(uColour, clamp(vAlpha * (1.0 + uHighlight * 1.8), 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

export const pointsShader = {
  vertexShader: pointsVertexShader,
  fragmentShader: pointsFragmentShader,
  uniforms: (twinkle = 1) => ({
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uTwinkle: { value: twinkle },
  }),
};

export const orbitShader = {
  vertexShader: orbitVertexShader,
  fragmentShader: orbitFragmentShader,
  uniforms: (colour) => ({
    uColour: { value: colour },
    uHead: { value: 0 },
    uBase: { value: 0.1 },
    uTrail: { value: 0.5 },
    uHighlight: { value: 0 },
    uPlanet: { value: [0, 0, 0] },
    uClear: { value: 0 },
  }),
};
