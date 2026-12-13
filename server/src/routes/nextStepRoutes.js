import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  getNextSteps,
  createNextStep,
  updateNextStep,
} from '../controllers/nextStepController.js';

const router = Router();
router.use(authenticate);

router.get('/', getNextSteps);
router.post('/', createNextStep);
router.patch('/:id', updateNextStep);

export default router;
