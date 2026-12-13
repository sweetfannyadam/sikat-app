import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { getDashboardSummary } from '../controllers/dashboardController.js';

const router = Router();
router.use(authenticate);

router.get('/summary', getDashboardSummary);

export default router;
