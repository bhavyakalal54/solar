import { findBody, meta, planets, star } from '../data/index.js';
import { HttpError } from '../middleware/errorHandler.js';

export function listPlanets(req, res) {
  const { type } = res.locals;
  const data = type ? planets.filter((planet) => planet.type === type) : planets;
  res.set('Cache-Control', 'public, max-age=300').json({ data, star, meta: { ...meta, count: data.length } });
}

export function getPlanet(req, res, next) {
  const body = findBody(res.locals.id);
  if (!body) return next(new HttpError(404, 'not_found', `No body called "${res.locals.id}".`));
  return res.set('Cache-Control', 'public, max-age=300').json({ data: body, meta });
}
