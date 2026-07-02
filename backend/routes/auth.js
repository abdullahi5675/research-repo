const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');

const router = express.Router();

// Register new student or lecturer (admin registration is a separate endpoint)
router.post('/register', [
    body('email').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('full_name').notEmpty().trim().withMessage('Full name is required'),
    body('role').isIn(['student', 'lecturer']).withMessage('Role must be either student or lecturer'),
    body('department').notEmpty().withMessage('Department is required'),
    body('faculty').notEmpty().withMessage('Faculty is required')
], authController.register);

// Register a new admin using their civil servant ID card number
router.post('/register-admin', [
    body('email').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('full_name').notEmpty().trim().withMessage('Full name is required'),
    body('admin_id_number').notEmpty().trim().withMessage('Civil servant ID card number is required'),
    body('designation').notEmpty().trim().withMessage('Designation/job title is required')
], authController.registerAdmin);

// Login user
router.post('/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
], authController.login);

module.exports = router;
