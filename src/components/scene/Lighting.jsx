/**
 * The planets shade themselves from the Sun's position in their own shaders
 * (including eclipse and ring shadows). These lights serve the standard
 * materials, such as the asteroids.
 */
export default function Lighting() {
  return (
    <>
      <pointLight color="#fff0da" intensity={3.1} decay={0} />
      <ambientLight color="#8d97d8" intensity={0.25} />
    </>
  );
}
