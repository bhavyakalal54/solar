// GLSL shared between shaders. All shading is done in linear light and ends
// with <colorspace_fragment>, which three.js expands for the current target.

export const noise3 = /* glsl */ `
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm3(vec3 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amplitude * noise3(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    amplitude *= 0.5;
  }
  return sum / 0.9375;
}
`;

/** Soft shadow cast on point p by a sphere (xyz centre, w radius) toward light l. */
export const sphereShadow = /* glsl */ `
float sphereShadow(vec3 p, vec3 l, vec4 sphere) {
  if (sphere.w <= 0.0) return 1.0;
  vec3 toCentre = sphere.xyz - p;
  float along = dot(toCentre, l);
  if (along <= 0.0) return 1.0;
  float miss = length(toCentre - l * along);
  return smoothstep(sphere.w * 0.75, sphere.w * 1.2, miss);
}
`;

/** Vertex shader for lit spheres: world position, normal and eastward tangent. */
export const surfaceVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec3 vTangentW;

void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormalW = mat3(modelMatrix) * normal;
  // For three.js SphereGeometry, increasing u runs along (z, 0, -x).
  vTangentW = mat3(modelMatrix) * vec3(position.z, 0.0, -position.x);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;
