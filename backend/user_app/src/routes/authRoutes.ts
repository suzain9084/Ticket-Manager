import { Router } from 'express';
import { currentUser, loginUser, registerUser } from '../controller/authController';
import { authenticate } from '../service/authMiddleware';

const router = Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', authenticate, currentUser);

export default router;
