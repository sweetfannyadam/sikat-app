import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  createActivity,
  deleteActivity,
} from '../controllers/activityController.js';

const router = Router();
router.use(authenticate);

router.post('/', createActivity);
router.delete('/:id', deleteActivity);

export default router;
