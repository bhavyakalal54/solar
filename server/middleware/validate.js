import { HttpError } from './errorHandler.js';

export const PLANET_TYPES = ['terrestrial', 'gas-giant', 'ice-giant'];
const ID_PATTERN = /^[a-z]{1,20}$/;

export function validatePlanetId(req, res, next) {
  const id = String(req.params.id).toLowerCase();
  if (!ID_PATTERN.test(id)) {
    return next(new HttpError(400, 'invalid_id', 'A body id may contain only letters, up to 20 of them.'));
  }
  res.locals.id = id;
  return next();
}

export function validatePlanetQuery(req, res, next) {
  const unknown = Object.keys(req.query).filter((key) => key !== 'type');
  if (unknown.length) {
    return next(new HttpError(400, 'invalid_query', 'Only the "type" query parameter is supported.'));
  }
  const { type } = req.query;
  if (type !== undefined && !PLANET_TYPES.includes(type)) {
    return next(new HttpError(400, 'invalid_query', `"type" must be one of: ${PLANET_TYPES.join(', ')}.`));
  }
  res.locals.type = type;
  return next();
}
