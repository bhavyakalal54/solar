import { MOONS, PLANETS } from '../../data/planets.js';
import { useStore } from '../../store/simulationStore.js';
import AsteroidBelt from './AsteroidBelt.jsx';
import Lighting from './Lighting.jsx';
import Moon from './Moon.jsx';
import Nebula from './Nebula.jsx';
import OrbitPath from './OrbitPath.jsx';
import Planet from './Planet.jsx';
import Starfield from './Starfield.jsx';
import Sun from './Sun.jsx';

export default function SolarSystem({ quality }) {
  const showMoons = useStore((state) => state.showMoons);
  const showBelt = useStore((state) => state.showBelt);

  return (
    <>
      <Lighting />
      <Starfield count={quality.stars} />
      <Nebula dust={quality.dust} />
      <Sun segments={quality.segments} />
      {PLANETS.map((planet) => (
        <Planet key={planet.id} planet={planet} segments={quality.segments} />
      ))}
      {showMoons &&
        MOONS.map((moon) => <Moon key={moon.id} moon={moon} segments={Math.round(quality.segments / 2)} />)}
      {PLANETS.map((planet) => (
        <OrbitPath key={planet.id} planet={planet} />
      ))}
      {showBelt && <AsteroidBelt count={quality.asteroids} />}
    </>
  );
}
