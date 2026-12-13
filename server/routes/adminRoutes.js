import { Router } from 'express';
import {
  getAllIssues,
  getAdminIssueById,
  updateIssueStatus,
} from '../controllers/adminIssueController.js';
import {
  getAdminIssueComments,
  addAdminIssueComment,
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/adminMiddleware.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/issues', getAllIssues);
router.get('/issues/:id', getAdminIssueById);
router.patch('/issues/:id/status', updateIssueStatus);
router.get('/issues/:id/comments', getAdminIssueComments);
router.post('/issues/:id/comments', addAdminIssueComment);

export default router;
