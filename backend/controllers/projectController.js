const Project = require('../models/Project');
const jwt = require('jsonwebtoken');
require('dotenv').config();

exports.upload = async (req, res) => {
    try {
        const { title, supervisor_name, department, faculty, abstract, keywords, co_authors, submission_year } = req.body;
        const author_id = req.user.id;
        const file_path = req.file ? req.file.path.replace(/\\/g, '/') : null;

        if (!file_path) {
            return res.status(400).json({ error: 'Project file (PDF or Word) is required' });
        }

        // Parse keywords into array
        const keywordsArray = keywords ? keywords.split(',').map(k => k.trim()) : [];

        const project = await Project.create({
            title,
            authorId: author_id,
            coAuthors: co_authors,
            supervisorName: supervisor_name,
            department,
            faculty,
            abstract,
            keywords: keywordsArray,
            filePath: file_path,
            submissionYear: submission_year
        });

        res.status(201).json({
            message: 'Project uploaded successfully and pending review',
            project
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to upload project' });
    }
};

exports.search = async (req, res) => {
    try {
        const filters = {
            query: req.query.query,
            department: req.query.department,
            year: req.query.year,
            keyword: req.query.keyword
        };
        
        const pagination = {
            page: parseInt(req.query.page) || 1,
            limit: parseInt(req.query.limit) || 20
        };

        const result = await Project.search(filters, pagination);

        res.json(result);
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Search failed' });
    }
};

exports.getProject = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if the requester is an admin or lecturer via optional auth token
        let isReviewer = false;
        const authHeader = req.headers['authorization'];
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded.role === 'admin' || decoded.role === 'lecturer') {
                    isReviewer = true;
                }
            } catch (_) { /* token invalid – treat as public */ }
        }

        // Increment view count
        await Project.incrementViews(id);

        // Reviewers can see pending projects; public only see approved
        const project = isReviewer
            ? await Project.findById(id)
            : await Project.findApprovedById(id);

        if (!project) {
            return res.status(404).json({ error: 'Project not found' });
        }

        res.json(project);
    } catch (error) {
        console.error('Error fetching project:', error);
        res.status(500).json({ error: 'Failed to fetch project' });
    }
};

exports.getUserProjects = async (req, res) => {
    try {
        const projects = await Project.findByAuthorId(req.user.id);
        res.json(projects);
    } catch (error) {
        console.error('Error fetching user projects:', error);
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
};
