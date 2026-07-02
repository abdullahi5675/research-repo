const Project = require('../models/Project');
const User = require('../models/User');
const nodemailer = require('nodemailer');
require('dotenv').config();

// Configure email transporter (optional)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

exports.getPendingProjects = async (req, res) => {
    try {
        const projects = await Project.findPending();
        res.json(projects);
    } catch (error) {
        console.error('Error fetching pending projects:', error);
        res.status(500).json({ error: 'Failed to fetch pending projects' });
    }
};

exports.reviewProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, reviewer_comments } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        // Get project and author info first for email
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        // Update project status
        const updatedProject = await Project.updateStatus(id, status, reviewer_comments);

        // Send email notification (optional)
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            const mailOptions = {
                from: process.env.EMAIL_USER,
                to: project.author_email,
                subject: `Your Project Has Been ${status.charAt(0).toUpperCase() + status.slice(1)}`,
                text: `Dear ${project.author_name},\n\nYour project "${project.title}" has been ${status}.\n${reviewer_comments ? `\nComments: ${reviewer_comments}` : ''}\n\nThank you for using our platform.`
            };

            transporter.sendMail(mailOptions).catch(err => console.log('Email error:', err));
        }

        res.json({
            message: `Project ${status} successfully`,
            project: updatedProject
        });
    } catch (error) {
        console.error('Review error:', error);
        res.status(500).json({ error: 'Failed to review project' });
    }
};

exports.getUsers = async (req, res) => {
    try {
        const users = await User.getAll();
        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};

exports.getStatistics = async (req, res) => {
    try {
        const userStats = await User.getStats();
        const projectStats = await Project.getStats();
        
        const stats = {
            total_users: userStats.total,
            total_students: userStats.students,
            total_lecturers: userStats.lecturers,
            total_projects: projectStats.total,
            approved_projects: projectStats.approved,
            pending_projects: projectStats.pending,
            rejected_projects: projectStats.rejected,
            total_views: projectStats.views
        };

        res.json(stats);
    } catch (error) {
        console.error('Error fetching statistics:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
};
