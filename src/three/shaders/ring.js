// Planetary rings: colour and opacity come from a radial strip texture; the
// planet's shadow, the unlit face and forward scattering are computed here.

const vertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uCentre;
uniform vec3 uAxis;
uniform float uPlanetRadius;
uniform float uOpacity;
uniform float uBrightness;

varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vec4 ring = texture2D(uMap, vec2(vUv.x, 0.5));
  vec3 L = normalize(-uCentre);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float sunSide = dot(L, uAxis);
  float viewSide = dot(V, uAxis);

  vec3 toCentre = uCentre - vWorldPos;
  float along = dot(toCentre, L);
  float shadow = 1.0;
  if (along > 0.0) {
    shadow = smoothstep(uPlanetRadius * 0.985, uPlanetRadius * 1.025, length(toCentre - L * along));
  }

  float lit = 0.5 + 0.5 * smoothstep(0.0, 0.3, abs(sunSide));
  vec3 colour = ring.rgb * lit * uBrightness;
  // From the unlit side only the thin material lets light through.
  if (sunSide * viewSide < 0.0) colour *= mix(0.8, 0.24, ring.a);
  colour += ring.rgb * pow(max(dot(-V, L), 0.0), 10.0) * (1.0 - ring.a) * 0.9;
  colour *= 0.05 + 0.95 * shadow;

  gl_FragColor = vec4(colour, ring.a * uOpacity);
  #include <colorspace_fragment>
}
`;

export const ringShader = {
  vertexShader,
  fragmentShader,
  uniforms: (planetRadius, { opacity, brightness }) => ({
    uMap: { value: null },
    uCentre: { value: [0, 0, 0] },
    uAxis: { value: [0, 1, 0] },
    uPlanetRadius: { value: planetRadius },
    uOpacity: { value: opacity },
    uBrightness: { value: brightness },
  }),
};
