const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

// Get all pending projects
router.get('/pending-projects', authenticateToken, authorizeRoles('admin', 'lecturer'), adminController.getPendingProjects);

// Review project (approve/reject)
router.put('/projects/:id/review', authenticateToken, authorizeRoles('admin', 'lecturer'), adminController.reviewProject);

// Get all users (admin only)
router.get('/users', authenticateToken, authorizeRoles('admin'), adminController.getUsers);

// Get statistics (admin only)
router.get('/statistics', authenticateToken, authorizeRoles('admin'), adminController.getStatistics);

module.exports = router;
