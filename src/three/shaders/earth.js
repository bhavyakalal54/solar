// Earth: day and night maps, ocean glint, drifting clouds with their shadows,
// sunrise colours at the terminator and a blue haze toward the limb.
import { sphereShadow, surfaceVertex } from './chunks.js';

const fragmentShader = /* glsl */ `
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uClouds;
uniform sampler2D uNormalMap;
uniform sampler2D uSpecular;
uniform float uNormalStrength;
uniform float uSpecFromDay;
uniform float uCloudShift;
uniform float uSunIntensity;
uniform float uAmbient;
uniform float uHighlight;
uniform vec4 uOccluders[4];

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec3 vTangentW;

${sphereShadow}

void main() {
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(-vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float tangentLength = max(length(vTangentW), 1e-4);
  vec3 T = vTangentW / tangentLength;
  vec3 B = cross(N, T);
  vec3 n = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
  n.xy *= uNormalStrength;
  vec3 detail = tangentLength > 1e-3 ? normalize(T * n.x + B * n.y + N * n.z) : N;

  float geometric = dot(N, L);
  float lambert = max(dot(detail, L), 0.0);
  float mu = max(dot(N, V), 0.0);
  float daylight = smoothstep(-0.06, 0.12, geometric);

  vec3 surface = texture2D(uDay, vUv).rgb;
  float water = texture2D(uSpecular, vUv).r;
  if (uSpecFromDay > 0.5) water = smoothstep(0.0, 0.05, surface.b - max(surface.r, surface.g));

  vec2 cloudUv = vUv + vec2(uCloudShift, 0.0);
  float cloud = texture2D(uClouds, cloudUv).r;
  // The shadow at this point comes from cloud lying toward the Sun.
  float cosLat = max(cos((vUv.y - 0.5) * 3.14159265), 0.15);
  vec2 sunward = vec2(dot(L, T) / (6.2831853 * cosLat), dot(L, B) / 3.14159265) * 0.009 / max(geometric, 0.3);
  float cloudShadow = texture2D(uClouds, cloudUv + sunward).r;

  float eclipse = 1.0;
  for (int i = 0; i < 4; i++) eclipse *= sphereShadow(vWorldPos, L, uOccluders[i]);

  vec3 sunColour = mix(vec3(1.0, 0.45, 0.2), vec3(1.0, 0.97, 0.94), smoothstep(0.0, 0.3, geometric));
  vec3 colour = surface * (sunColour * uSunIntensity * lambert * daylight * (1.0 - 0.5 * cloudShadow) * eclipse + uAmbient);

  vec3 H = normalize(L + V);
  float highlight = max(dot(N, H), 0.0);
  float glint = pow(highlight, 160.0) * 0.75 + pow(highlight, 22.0) * 0.1;
  colour += sunColour * glint * water * (1.0 - cloud) * daylight * eclipse;

  vec3 cloudColour = sunColour * uSunIntensity * 0.82 * smoothstep(-0.08, 0.75, geometric) * eclipse + vec3(uAmbient * 0.5);
  colour = mix(colour, cloudColour, smoothstep(0.02, 0.98, cloud));

  float night = 1.0 - smoothstep(-0.16, 0.05, geometric);
  colour += texture2D(uNight, vUv).rgb * vec3(1.35, 1.12, 0.8) * night * (1.0 - 0.82 * cloud);

  vec3 air = vec3(0.16, 0.42, 1.0);
  float haze = pow(1.0 - mu, 2.6);
  colour += air * 0.03 * daylight;
  colour = mix(colour, air * smoothstep(-0.2, 0.65, geometric), clamp(haze * 0.82, 0.0, 1.0));
  colour += vec3(0.85, 0.3, 0.08) * exp(-pow(geometric / 0.1, 2.0)) * haze * 0.45;
  colour += vec3(0.34, 0.3, 0.75) * pow(1.0 - mu, 3.0) * uHighlight;

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}
`;

export const earthShader = {
  vertexShader: surfaceVertex,
  fragmentShader,
  uniforms: () => ({
    uDay: { value: null },
    uNight: { value: null },
    uClouds: { value: null },
    uNormalMap: { value: null },
    uSpecular: { value: null },
    uNormalStrength: { value: 0.85 },
    uSpecFromDay: { value: 0 },
    uCloudShift: { value: 0 },
    uSunIntensity: { value: 1.18 },
    uAmbient: { value: 0.02 },
    uHighlight: { value: 0 },
    uOccluders: { value: new Float32Array(16) },
  }),
};
