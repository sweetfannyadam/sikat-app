import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  getClients,
  createClient,
  getClientById,
  updateClient,
} from '../controllers/clientController.js';

const router = Router();
router.use(authenticate);

router.get('/', getClients);
router.post('/', createClient);
router.get('/:id', getClientById);
router.patch('/:id', updateClient);

export default router;
