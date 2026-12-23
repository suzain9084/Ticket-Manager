import { Router } from 'express';
import {
  activity,
  comment,
  create,
  get,
  list,
  remove,
  stats,
  update
} from '../controller/ticketController';
import { authenticate } from '../service/authMiddleware';

const router = Router();

router.use(authenticate);
router.get('/', list);
router.post('/', create);
router.get('/stats', stats);
router.get('/:id/activity', activity);
router.post('/:id/comments', comment);
router.get('/:id', get);
router.patch('/:id', update);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;
