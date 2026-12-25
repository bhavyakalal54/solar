// A shell just outside a planet (drawn from its inner face, additively) whose
// glow depends on how close each view ray passes to the surface.

const vertexShader = /* glsl */ `
varying vec3 vWorldPos;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uCentre;
uniform float uRadius;
uniform float uThickness;
uniform vec3 uColour;
uniform float uIntensity;

varying vec3 vWorldPos;

void main() {
  vec3 ray = normalize(vWorldPos - cameraPosition);
  vec3 closest = cameraPosition + ray * dot(uCentre - cameraPosition, ray);
  vec3 radial = closest - uCentre;
  float distanceToCentre = length(radial);
  float height = (distanceToCentre - uRadius) / uThickness;
  float density = exp(-max(height, 0.0) * 3.6) * (1.0 - smoothstep(0.55, 1.0, height));

  vec3 sunDirection = normalize(-uCentre);
  float lit = smoothstep(-0.32, 0.4, dot(radial / max(distanceToCentre, 1e-4), sunDirection));
  float forward = pow(max(dot(ray, sunDirection), 0.0), 6.0);

  gl_FragColor = vec4(uColour * density * lit * uIntensity * (1.0 + 1.6 * forward), 1.0);
  #include <colorspace_fragment>
}
`;

export const atmosphereShader = {
  vertexShader,
  fragmentShader,
  uniforms: (radius, { thickness, colour, intensity }) => ({
    uCentre: { value: [0, 0, 0] },
    uRadius: { value: radius },
    uThickness: { value: radius * thickness },
    uColour: { value: colour },
    uIntensity: { value: intensity },
  }),
};
