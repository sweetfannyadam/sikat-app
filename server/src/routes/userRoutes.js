import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/role.js';
import {
  getUsers,
  createUser,
  updateUser,
} from '../controllers/userController.js';

const router = Router();
router.use(authenticate);

router.get('/', getUsers);
router.post('/', requireRole('BM'), createUser);
router.patch('/:id', requireRole('BM'), updateUser);

export default router;
