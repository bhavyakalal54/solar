import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useStore } from '../../store/simulationStore.js';

/** Bloom only catches values above the threshold: the Sun and its glow. */
export default function Effects({ multisampling }) {
  const enabled = useStore((state) => state.bloom);
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={multisampling} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.95} luminanceSmoothing={0.15} radius={0.72} />
      <Vignette offset={0.3} darkness={0.55} />
    </EffectComposer>
  );
}
