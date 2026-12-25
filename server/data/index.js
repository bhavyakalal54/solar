import planetData from './planets.json' with { type: 'json' };
import appConfig from './config.json' with { type: 'json' };

export const meta = planetData.meta;
export const bodies = planetData.bodies;
export const star = bodies.find((body) => body.type === 'star');
export const planets = bodies.filter((body) => body.type !== 'star').sort((a, b) => a.order - b.order);
export const config = appConfig;

export const findBody = (id) => bodies.find((body) => body.id === id);
