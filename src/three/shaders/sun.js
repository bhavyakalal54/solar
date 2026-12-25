// The Sun is entirely procedural: a churning photosphere, a camera-facing
// corona and looping prominences. Colours exceed 1.0 so that bloom picks them up.
import { noise3 } from './chunks.js';

const surfaceVertexShader = /* glsl */ `
varying vec3 vObject;
varying vec3 vNormalW;
varying vec3 vWorldPos;

void main() {
  vObject = normalize(position);
  vNormalW = mat3(modelMatrix) * normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const surfaceFragmentShader = /* glsl */ `
uniform float uTime;

varying vec3 vObject;
varying vec3 vNormalW;
varying vec3 vWorldPos;

${noise3}

void main() {
  vec3 p = vObject;
  float t = uTime;
  vec3 flow = vec3(
    noise3(p * 4.0 + t * 0.09),
    noise3(p * 4.0 + 5.2 - t * 0.08),
    noise3(p * 4.0 + 9.7 + t * 0.07)) - 0.5;
  float cells = fbm3(p * 9.0 + flow * 2.2 + vec3(0.0, t * 0.14, 0.0));
  float grain = noise3(p * 44.0 + flow * 5.0 + t * 0.55);
  float region = fbm3(p * 2.4 + flow + t * 0.03);
  float spots = smoothstep(0.66, 0.8, fbm3(p * 3.4 + 17.0 + t * 0.008));

  float heat = clamp((cells - 0.5) * 2.1 + (grain - 0.5) * 0.42 + (region - 0.5) * 1.5 + 0.5, 0.0, 1.0);
  vec3 colour = mix(vec3(0.72, 0.09, 0.003), vec3(1.18, 0.34, 0.012), smoothstep(0.05, 0.45, heat));
  colour = mix(colour, vec3(1.65, 0.75, 0.09), smoothstep(0.45, 0.75, heat));
  colour = mix(colour, vec3(2.5, 1.75, 0.7), smoothstep(0.76, 1.0, heat));
  colour *= 1.0 - 0.8 * spots;

  float mu = max(dot(normalize(vNormalW), normalize(cameraPosition - vWorldPos)), 0.0);
  colour *= 0.52 + 0.6 * pow(mu, 0.45);
  colour += vec3(1.5, 0.42, 0.04) * pow(1.0 - mu, 3.0);

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}
`;

const coronaVertexShader = /* glsl */ `
uniform float uHalfSize;
varying vec2 vPlane;

void main() {
  vPlane = position.xy;
  // Offset in view space so the quad always faces the camera.
  vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  centre.xy += position.xy * uHalfSize;
  gl_Position = projectionMatrix * centre;
}
`;

const coronaFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uHalfSize;
uniform float uSunRadius;
varying vec2 vPlane;

${noise3}

void main() {
  float r = length(vPlane) * uHalfSize / uSunRadius;
  if (r < 0.92) discard;
  float angle = atan(vPlane.y, vPlane.x);
  vec3 around = vec3(cos(angle) * 2.3, sin(angle) * 2.3, uTime * 0.05);
  float streamers = noise3(around * 1.9 + vec3(0.0, 0.0, r * 0.4 - uTime * 0.06)) * 0.62
                  + noise3(around * 5.5 - vec3(0.0, 0.0, r * 1.1 + uTime * 0.12)) * 0.38;

  float d = max(r - 1.0, 0.0);
  float glow = exp(-d * 7.0) * 0.85
             + exp(-d * 2.1) * 0.34 * pow(0.25 + 1.45 * streamers, 2.0)
             + 0.035 / (1.0 + d * d * 2.5);
  float fade = 1.0 - smoothstep(0.55, 1.0, length(vPlane));
  vec3 colour = mix(vec3(1.0, 0.27, 0.025), vec3(1.0, 0.68, 0.27), exp(-d * 3.2));

  gl_FragColor = vec4(colour * glow * fade, 1.0);
  #include <colorspace_fragment>
}
`;

const prominenceVertexShader = /* glsl */ `
attribute float aPhase;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewDir;
varying float vPhase;

void main() {
  vUv = uv;
  vPhase = aPhase;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalMatrix * normal;
  vViewDir = -view.xyz;
  gl_Position = projectionMatrix * view;
}
`;

const prominenceFragmentShader = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewDir;
varying float vPhase;

${noise3}

void main() {
  float flow = noise3(vec3(vUv.x * 13.0 - uTime * 0.8, vUv.y * 4.0, vPhase * 9.0 + uTime * 0.12));
  float pulse = smoothstep(-0.35, 0.85, sin(uTime * 0.21 + vPhase * 6.2831));
  float soft = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.7);
  float ends = smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
  float strength = soft * ends * pulse * (0.12 + 1.5 * flow * flow);

  gl_FragColor = vec4(vec3(1.55, 0.4, 0.045) * strength, 1.0);
  #include <colorspace_fragment>
}
`;

export const sunSurfaceShader = {
  vertexShader: surfaceVertexShader,
  fragmentShader: surfaceFragmentShader,
  uniforms: () => ({ uTime: { value: 0 } }),
};

export const coronaShader = {
  vertexShader: coronaVertexShader,
  fragmentShader: coronaFragmentShader,
  uniforms: (sunRadius) => ({
    uTime: { value: 0 },
    uSunRadius: { value: sunRadius },
    uHalfSize: { value: sunRadius * 3.6 },
  }),
};

export const prominenceShader = {
  vertexShader: prominenceVertexShader,
  fragmentShader: prominenceFragmentShader,
  uniforms: () => ({ uTime: { value: 0 } }),
};
