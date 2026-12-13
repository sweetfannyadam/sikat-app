import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/role.js';
import {
  getTargets,
  upsertTargets,
  getUsers,
} from '../controllers/settingController.js';

const router = Router();
router.use(authenticate);

router.get('/targets', getTargets);
router.put('/targets', requireRole(['KACAB']), upsertTargets);
router.get('/users', getUsers);

export default router;
