import { Router } from 'express';
import { getConfig, getHealth } from '../controllers/configController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/config', getConfig);

export default router;
