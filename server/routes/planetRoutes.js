import { Router } from 'express';
import { getPlanet, listPlanets } from '../controllers/planetController.js';
import { validatePlanetId, validatePlanetQuery } from '../middleware/validate.js';

const router = Router();

router.get('/', validatePlanetQuery, listPlanets);
router.get('/:id', validatePlanetId, getPlanet);

export default router;
