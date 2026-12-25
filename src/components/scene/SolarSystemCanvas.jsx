import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { actions, simulationStore, useStore } from '../../store/simulationStore.js';
import { textureStore } from '../../three/textureStore.js';
import { CAMERA } from '../../utils/constants.js';
import { QUALITY, detectQuality } from '../../utils/device.js';
import CameraRig from './CameraRig.jsx';
import Effects from './Effects.jsx';
import LabelProjector from './LabelProjector.jsx';
import SimulationDriver from './SimulationDriver.jsx';
import SolarSystem from './SolarSystem.jsx';

export default function SolarSystemCanvas() {
  const setting = useStore((state) => state.quality);
  const ready = useStore((state) => state.ready);
  const detected = useMemo(() => detectQuality(), []);
  const level = setting === 'auto' ? detected : setting;
  const quality = QUALITY[level];
  const [struggling, setStruggling] = useState(false);

  useEffect(() => {
    let active = true;
    textureStore
      .preload((progress) => simulationStore.set({ progress }))
      .then(() => {
        if (active) simulationStore.set({ ready: true });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Canvas
      flat
      aria-label="Interactive 3D view of the Solar System"
      dpr={[quality.dpr[0], struggling ? quality.dpr[0] : quality.dpr[1]]}
      camera={{ fov: CAMERA.fov, near: CAMERA.near, far: CAMERA.far, position: [0, 220, 340] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () =>
          actions.notify('The graphics context was lost. Reload the page if the view does not return.'),
        );
      }}
    >
      <color attach="background" args={['#02030a']} />
      <PerformanceMonitor onDecline={() => setStruggling(true)} onIncline={() => setStruggling(false)} />
      <CameraRig />
      {ready && (
        <>
          <SimulationDriver />
          <SolarSystem key={level} quality={quality} />
          <LabelProjector />
        </>
      )}
      <Effects multisampling={quality.multisampling} />
    </Canvas>
  );
}
