import { Router } from 'express';
import {
  createIssue,
  getMyIssues,
  getIssueById,
  updateMyIssue,
  deleteMyIssue,
} from '../controllers/issueController.js';
import {
  getStudentIssueComments,
  addStudentIssueComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.post('/', createIssue);
router.get('/', getMyIssues);
router.get('/:id', getIssueById);
router.patch('/:id', updateMyIssue);
router.delete('/:id', deleteMyIssue);
router.get('/:id/comments', getStudentIssueComments);
router.post('/:id/comments', addStudentIssueComment);

export default router;
