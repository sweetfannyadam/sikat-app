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

const PRIVILEGED_ROLES = ['BM'];

router.get('/targets', getTargets);
router.put('/targets', requireRole(PRIVILEGED_ROLES), upsertTargets);
router.get('/users', getUsers);

export default router;
