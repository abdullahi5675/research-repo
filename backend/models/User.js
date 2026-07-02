const db = require('../config/database');

class User {
    static async findByEmail(email) {
        const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        return result.rows[0];
    }

    static async findById(id) {
        const result = await db.query('SELECT * FROM users WHERE id = $1', [id]);
        return result.rows[0];
    }

    static async create(userData) {
        const { email, passwordHash, fullName, role, department, faculty, matricNumber, staffNumber } = userData;
        const result = await db.query(
            `INSERT INTO users (email, password_hash, full_name, role, department, faculty, matric_number, staff_number) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, email, full_name, role`,
            [email, passwordHash, fullName, role, department || null, faculty || null, matricNumber || null, staffNumber || null]
        );
        return result.rows[0];
    }

    // Admin registration uses civil servant ID card number and designation
    static async createAdmin(userData) {
        const { email, passwordHash, fullName, adminIdNumber, designation } = userData;
        const result = await db.query(
            `INSERT INTO users (email, password_hash, full_name, role, admin_id_number, designation)
             VALUES ($1, $2, $3, 'admin', $4, $5)
             RETURNING id, email, full_name, role, designation`,
            [email, passwordHash, fullName, adminIdNumber, designation]
        );
        return result.rows[0];
    }

    static async getAll() {
        const result = await db.query(
            `SELECT id, email, full_name, role, department, faculty, created_at 
             FROM users 
             ORDER BY created_at DESC`
        );
        return result.rows;
    }
    
    static async getStats() {
        const totalUsers = await db.query('SELECT COUNT(*) FROM users');
        const students = await db.query("SELECT COUNT(*) FROM users WHERE role = 'student'");
        const lecturers = await db.query("SELECT COUNT(*) FROM users WHERE role = 'lecturer'");
        
        return {
            total: parseInt(totalUsers.rows[0].count),
            students: parseInt(students.rows[0].count),
            lecturers: parseInt(lecturers.rows[0].count)
        };
    }
}

module.exports = User;
