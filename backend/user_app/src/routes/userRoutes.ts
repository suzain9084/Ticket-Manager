import { Router } from 'express';
import { listUsers } from '../controller/authController';
import { authenticate } from '../service/authMiddleware';

const router = Router();

router.use(authenticate);
router.get('/', listUsers);

export default router;
