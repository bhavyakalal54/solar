// Planets and moons other than Earth. The Sun sits at the world origin.
import { sphereShadow, surfaceVertex } from './chunks.js';

const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uNormalMap;
uniform sampler2D uRingMap;
uniform float uNormalStrength;
uniform float uSunIntensity;
uniform float uAmbient;
uniform float uLunar;
uniform float uLimb;
uniform vec3 uRimColour;
uniform float uTerminator;
uniform float uShift;
uniform float uWobble;
uniform float uTime;
uniform float uHighlight;
uniform vec4 uOccluders[4];
uniform vec3 uCentre;
uniform vec3 uRingAxis;
uniform vec2 uRingRange;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec3 vTangentW;

${sphereShadow}

// Sunlight blocked by the planet's own rings.
float ringShadow(vec3 p, vec3 l) {
  if (uRingRange.y <= 0.0) return 1.0;
  float facing = dot(l, uRingAxis);
  if (abs(facing) < 1e-4) return 1.0;
  float t = dot(uCentre - p, uRingAxis) / facing;
  if (t <= 0.0) return 1.0;
  float u = (length(p + l * t - uCentre) - uRingRange.x) / (uRingRange.y - uRingRange.x);
  if (u <= 0.0 || u >= 1.0) return 1.0;
  return 1.0 - 0.85 * texture2D(uRingMap, vec2(u, 0.5)).a;
}

void main() {
  vec2 uv = vUv;
  uv.x += uShift + uWobble * sin(uTime * 0.09 + vUv.y * 38.0);

  vec3 N = normalize(vNormalW);
  vec3 L = normalize(-vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 detail = N;
  float tangentLength = length(vTangentW);
  if (uNormalStrength > 0.0 && tangentLength > 1e-4) {
    vec3 T = vTangentW / tangentLength;
    vec3 B = cross(N, T);
    vec3 n = texture2D(uNormalMap, uv).xyz * 2.0 - 1.0;
    n.xy *= uNormalStrength;
    detail = normalize(T * n.x + B * n.y + N * n.z);
  }

  float geometric = dot(N, L);
  float lambert = max(dot(detail, L), 0.0);
  float mu = max(dot(N, V), 0.0);
  // Airless rock reflects more evenly across the disc than a matte ball would.
  float lunar = lambert / (lambert + mu + 0.02) * 1.8;
  float diffuse = mix(lambert, lunar, uLunar) * smoothstep(-uTerminator, uTerminator + 0.06, geometric);

  float shadow = ringShadow(vWorldPos, L);
  for (int i = 0; i < 4; i++) shadow *= sphereShadow(vWorldPos, L, uOccluders[i]);

  vec3 albedo = texture2D(uMap, uv).rgb;
  vec3 colour = albedo * (uSunIntensity * diffuse * shadow + uAmbient);
  colour *= mix(1.0, 0.3 + 0.7 * pow(mu, 0.5), uLimb);
  float rim = pow(1.0 - mu, 3.0);
  colour += uRimColour * rim * smoothstep(-0.25, 0.55, geometric) * shadow;
  colour += vec3(0.34, 0.3, 0.75) * rim * uHighlight;

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}
`;

export const planetShader = {
  vertexShader: surfaceVertex,
  fragmentShader,
  /** `look` comes from data/planets.js; textures are assigned as they load. */
  uniforms: (look = {}) => ({
    uMap: { value: null },
    uNormalMap: { value: null },
    uRingMap: { value: null },
    uNormalStrength: { value: look.normal ? (look.normalStrength ?? 1) : 0 },
    uSunIntensity: { value: 1.12 },
    uAmbient: { value: 0.018 },
    uLunar: { value: look.lunar ?? 0.6 },
    uLimb: { value: look.limb ?? 0 },
    uRimColour: { value: look.rim ?? [0, 0, 0] },
    uTerminator: { value: look.terminator ?? 0.03 },
    uShift: { value: 0 },
    uWobble: { value: look.wobble ?? 0 },
    uTime: { value: 0 },
    uHighlight: { value: 0 },
    uOccluders: { value: new Float32Array(16) },
    uCentre: { value: [0, 0, 0] },
    uRingAxis: { value: [0, 1, 0] },
    uRingRange: { value: [0, 0] },
  }),
};
