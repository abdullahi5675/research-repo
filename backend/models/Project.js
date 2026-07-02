const db = require('../config/database');

class Project {
    static async create(projectData) {
        const { title, authorId, coAuthors, supervisorName, department, faculty, abstract, keywords, filePath, submissionYear } = projectData;
        const result = await db.query(
            `INSERT INTO projects 
             (title, author_id, co_authors, supervisor_name, department, faculty, abstract, keywords, file_path, submission_year, status) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
             RETURNING id, title, status`,
            [title, authorId, coAuthors || null, supervisorName, department, faculty, abstract, keywords, filePath, submissionYear || new Date().getFullYear(), 'pending']
        );
        return result.rows[0];
    }

    static async findById(id) {
        const result = await db.query(
            `SELECT p.*, u.full_name as author_name, u.email as author_email 
             FROM projects p
             JOIN users u ON p.author_id = u.id
             WHERE p.id = $1`,
            [id]
        );
        return result.rows[0];
    }

    static async findApprovedById(id) {
        const result = await db.query(
            `SELECT p.*, u.full_name as author_name, u.email as author_email 
             FROM projects p
             JOIN users u ON p.author_id = u.id
             WHERE p.id = $1 AND p.status = 'approved'`,
            [id]
        );
        return result.rows[0];
    }
    
    static async findByAuthorId(authorId) {
        const result = await db.query(
            `SELECT * FROM projects WHERE author_id = $1 ORDER BY created_at DESC`,
            [authorId]
        );
        return result.rows;
    }

    static async findPending() {
        const result = await db.query(
            `SELECT p.*, u.full_name as author_name, u.email as author_email 
             FROM projects p
             JOIN users u ON p.author_id = u.id
             WHERE p.status = 'pending'
             ORDER BY p.created_at ASC`
        );
        return result.rows;
    }

    static async updateStatus(id, status, comments = null) {
        let query, params;
        if (status === 'approved') {
            query = `UPDATE projects SET status = $1, published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`;
            params = ['approved', id];
        } else {
            query = `UPDATE projects SET status = $1, reviewer_comments = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *`;
            params = ['rejected', comments, id];
        }
        
        const result = await db.query(query, params);
        return result.rows[0];
    }

    static async incrementViews(id) {
        await db.query('UPDATE projects SET views_count = views_count + 1 WHERE id = $1', [id]);
    }

    static async search(filters = {}, pagination = { page: 1, limit: 20 }) {
        const { query, department, year, keyword } = filters;
        const { page, limit } = pagination;
        const offset = (page - 1) * limit;

        let sqlQuery = `
            SELECT p.*, u.full_name as author_name, u.email as author_email 
            FROM projects p
            JOIN users u ON p.author_id = u.id
            WHERE p.status = 'approved'
        `;
        let countQuery = `SELECT COUNT(*) FROM projects WHERE status = 'approved'`;
        let queryParams = [];
        let countParams = [];
        let paramIndex = 1;

        if (query) {
            sqlQuery += ` AND (p.title ILIKE $${paramIndex} OR p.abstract ILIKE $${paramIndex})`;
            countQuery += ` AND (title ILIKE $1 OR abstract ILIKE $1)`;
            queryParams.push(`%${query}%`);
            countParams.push(`%${query}%`);
            paramIndex++;
        }

        if (department) {
            sqlQuery += ` AND p.department = $${paramIndex}`;
            countQuery += ` AND department = $${countParams.length + 1}`;
            queryParams.push(department);
            countParams.push(department);
            paramIndex++;
        }

        if (year) {
            sqlQuery += ` AND p.submission_year = $${paramIndex}`;
            countQuery += ` AND submission_year = $${countParams.length + 1}`;
            queryParams.push(year);
            countParams.push(year);
            paramIndex++;
        }

        if (keyword) {
            sqlQuery += ` AND $${paramIndex} = ANY(p.keywords)`;
            // For count query, notice paramIndex mismatch handling if needed, 
            // but simplified here assuming consistent order or re-indexing logic could be abstracted.
            // Actually manual param index management is tricky. 
            // Better to rely on the fact that params are pushed in same order.
            countQuery += ` AND $${countParams.length + 1} = ANY(keywords)`;
            queryParams.push(keyword);
            countParams.push(keyword);
            paramIndex++;
        }

        const countResult = await db.query(countQuery, countParams);
        const total = parseInt(countResult.rows[0].count);

        sqlQuery += ` ORDER BY p.published_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        queryParams.push(limit, offset);

        const result = await db.query(sqlQuery, queryParams);

        return {
            projects: result.rows,
            total,
            page,
            totalPages: Math.ceil(total / limit)
        };
    }
    
    static async getStats() {
        const totalProjects = await db.query('SELECT COUNT(*) FROM projects');
        const approved = await db.query("SELECT COUNT(*) FROM projects WHERE status = 'approved'");
        const pending = await db.query("SELECT COUNT(*) FROM projects WHERE status = 'pending'");
        const rejected = await db.query("SELECT COUNT(*) FROM projects WHERE status = 'rejected'");
        const totalViews = await db.query("SELECT COALESCE(SUM(views_count), 0) as total FROM projects");
        
        return {
            total: parseInt(totalProjects.rows[0].count),
            approved: parseInt(approved.rows[0].count),
            pending: parseInt(pending.rows[0].count),
            rejected: parseInt(rejected.rows[0].count),
            views: parseInt(totalViews.rows[0].total)
        };
    }
}

module.exports = Project;
