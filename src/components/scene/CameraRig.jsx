// Connects the camera director to the real camera and OrbitControls. It runs
// before the controls update (priority -2) so their damping builds on our pose.
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import { visualFor } from '../../data/planets.js';
import { texturesFor } from '../../data/textures.js';
import { takeCommands } from '../../simulation/commands.js';
import { director } from '../../simulation/instance.js';
import { actions, simulationStore } from '../../store/simulationStore.js';
import { textureStore } from '../../three/textureStore.js';
import { CAMERA, CLICK_SLOP_PX } from '../../utils/constants.js';
import { frameFor, freeView } from '../../utils/layout.js';

/** Swap in full-resolution textures for a body about to be viewed closely. */
const sharpen = (id) => {
  if (id) textureStore.upgrade(texturesFor(visualFor(id)));
};

function perform(command, pose) {
  switch (command.type) {
    case 'intro':
      ['earth', 'jupiter', 'saturn'].forEach(sharpen);
      return director.intro();
    case 'focus':
      director.focus(command.id, pose);
      sharpen(command.id);
      break;
    case 'home':
      director.home(pose);
      break;
    case 'overview':
      director.overview(pose);
      break;
    case 'tour':
      director.startTour(pose);
      break;
    case 'stopTour':
      director.stopTour();
      break;
    case 'zoom':
      director.zoomBy(command.factor);
      break;
    case 'rotate':
      director.rotateBy(command.azimuth, command.elevation);
      break;
    default:
      break;
  }
  return pose;
}

export default function CameraRig() {
  const controls = useRef();
  const camera = useThree((state) => state.camera);
  const element = useThree((state) => state.gl.domElement);
  const size = useThree((state) => state.size);
  const shift = useRef([0, 0]);
  const scratch = useMemo(() => new Vector3(), []);

  useEffect(() => {
    director.view = { fov: camera.fov, aspect: window.innerWidth / window.innerHeight };
    camera.position.fromArray(director.introStart().offset);
    director.onTourStep = (id) => {
      actions.tourStep(id);
      sharpen(id);
    };

    // A drag or a wheel turn means the user wants the camera.
    let press = null;
    const takeOver = () => {
      director.interrupt();
      actions.interrupt();
    };
    const onDown = (event) => {
      press = [event.clientX, event.clientY];
    };
    const onMove = (event) => {
      if (press && event.buttons && Math.hypot(event.clientX - press[0], event.clientY - press[1]) > CLICK_SLOP_PX) {
        press = null;
        takeOver();
      }
    };
    const onUp = () => {
      press = null;
    };

    // Moves and releases are heard on the window: the controls may capture the
    // pointer on a parent element, after which the canvas no longer sees them.
    const listeners = [
      [element, 'pointerdown', onDown],
      [element, 'wheel', takeOver],
      [window, 'pointermove', onMove],
      [window, 'pointerup', onUp],
      [window, 'pointercancel', onUp],
    ];
    listeners.forEach(([target, type, handler]) => target.addEventListener(type, handler, { passive: true }));
    return () => listeners.forEach(([target, type, handler]) => target.removeEventListener(type, handler));
  }, [camera, element]);

  useFrame((_, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const dt = Math.min(delta, 0.1);
    const state = simulationStore.get();
    const frame = frameFor({
      width: size.width,
      height: size.height,
      selected: Boolean(state.selectedId),
      hero: !state.heroDismissed,
      uiHidden: state.uiHidden,
    });
    director.view = freeView(camera.fov, size.height, frame);
    director.cinematic = state.cinematic;
    director.reducedMotion = state.reducedMotion;

    scratch.subVectors(camera.position, orbit.target);
    let pose = { target: orbit.target.toArray(), offset: scratch.toArray() };
    for (const command of takeCommands()) pose = perform(command, pose);
    const next = director.update(dt, pose);
    orbit.target.fromArray(next.target);
    camera.position.fromArray(next.target).add(scratch.fromArray(next.offset));
    orbit.minDistance = director.minDistance;

    const [x, y] = frame.shift;
    const ease = 1 - Math.exp(-dt * 3);
    shift.current[0] += (x - shift.current[0]) * ease;
    shift.current[1] += (y - shift.current[1]) * ease;
    camera.setViewOffset(size.width, size.height, shift.current[0], shift.current[1], size.width, size.height);
  }, -2);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      zoomSpeed={0.85}
      panSpeed={0.7}
      maxDistance={CAMERA.maxDistance}
    />
  );
}
