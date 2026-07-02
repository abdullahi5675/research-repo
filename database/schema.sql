-- =========================================================
--  ResearchRepo Database Schema
--  Run via: node backend/scripts/init_db.js
--  Safe to re-run (uses IF NOT EXISTS and ON CONFLICT)
-- =========================================================

-- NOTE: The lines below are stripped by init_db.js at runtime.
--       Do NOT remove them — they are used when running via psql directly.
DROP DATABASE IF EXISTS research_repo;
CREATE DATABASE research_repo;
\c research_repo;

-- ---------------------------------------------------------
-- USERS TABLE
-- Stores all user accounts: students, lecturers, and admins
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL          PRIMARY KEY,
    email           VARCHAR(100)    UNIQUE NOT NULL,
    password_hash   VARCHAR(255)    NOT NULL,
    full_name       VARCHAR(100)    NOT NULL,
    role            VARCHAR(20)     CHECK (role IN ('student', 'lecturer', 'admin')) NOT NULL,

    -- Student / Lecturer fields
    department      VARCHAR(100),
    faculty         VARCHAR(100),
    matric_number   VARCHAR(50)     UNIQUE,     -- Students only
    staff_number    VARCHAR(50)     UNIQUE,     -- Lecturers only

    -- Admin / Civil Servant fields
    admin_id_number VARCHAR(100)    UNIQUE,     -- Government / civil servant ID card number
    designation     VARCHAR(150),               -- Job title / designation (e.g., Deputy Registrar)

    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- PROJECTS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
    id                  SERIAL          PRIMARY KEY,
    title               VARCHAR(255)    NOT NULL,
    author_id           INTEGER         REFERENCES users(id) ON DELETE CASCADE,
    co_authors          TEXT,
    supervisor_name     VARCHAR(100)    NOT NULL,
    department          VARCHAR(100)    NOT NULL,
    faculty             VARCHAR(100)    NOT NULL,
    abstract            TEXT            NOT NULL,
    keywords            TEXT[],
    file_path           VARCHAR(255),
    status              VARCHAR(20)     CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    submission_year     INTEGER,
    views_count         INTEGER         DEFAULT 0,
    downloads_count     INTEGER         DEFAULT 0,
    reviewer_comments   TEXT,
    created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    published_at        TIMESTAMP,
    updated_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- INDEXES (skip silently if they already exist)
-- ---------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_email        ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role         ON users(role);
CREATE INDEX IF NOT EXISTS idx_projects_status    ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_dept      ON projects(department);
CREATE INDEX IF NOT EXISTS idx_projects_author    ON projects(author_id);
CREATE INDEX IF NOT EXISTS idx_projects_keywords  ON projects USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_projects_title     ON projects USING GIN(to_tsvector('english', title));
CREATE INDEX IF NOT EXISTS idx_projects_abstract  ON projects USING GIN(to_tsvector('english', abstract));

-- ---------------------------------------------------------
-- VIEW: approved_projects
-- ---------------------------------------------------------
CREATE OR REPLACE VIEW approved_projects AS
    SELECT p.*, u.full_name AS author_name, u.email AS author_email
    FROM   projects p
    JOIN   users    u ON p.author_id = u.id
    WHERE  p.status = 'approved';

-- ---------------------------------------------------------
-- SEED: Default admin account
-- Password hash is injected by init_db.js at runtime.
-- ON CONFLICT DO NOTHING prevents duplicate on re-runs.
-- ---------------------------------------------------------
INSERT INTO users (email, password_hash, full_name, role, admin_id_number, designation)
VALUES (
    'admin@university.edu.ng',
    '$2b$10$YourHashedPasswordHere',
    'System Administrator',
    'admin',
    'CS/FED/NG/SEED0001',
    'System Administrator'
)
ON CONFLICT (email) DO NOTHING;

-- Default seed password: admin123  (CHANGE in production!)

