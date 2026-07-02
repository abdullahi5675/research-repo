/**
 * ResearchRepo — Database Initialisation Script
 * -----------------------------------------------
 * Usage (from the project root):
 *   node backend/scripts/init_db.js            → fresh init (creates DB + tables)
 *   node backend/scripts/init_db.js --migrate  → safe migration (adds new columns only)
 *
 * Both modes are safe to re-run — tables/indexes use IF NOT EXISTS and
 * the seed INSERT uses ON CONFLICT DO NOTHING.
 */

const { Client } = require('pg');
const fs         = require('fs');
const path       = require('path');
const bcrypt     = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const baseConfig = {
    user:     process.env.DB_USER,
    host:     process.env.DB_HOST,
    password: process.env.DB_PASSWORD,
    port:     Number(process.env.DB_PORT) || 5432,
};

const targetDbName = process.env.DB_NAME;
const isMigrate    = process.argv.includes('--migrate');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Run every SQL statement in the file one-by-one (pg driver limitation). */
async function runSchema(client, rawSql) {
    // Strip lines that only work inside psql (DROP DATABASE / CREATE DATABASE / \c)
    const cleaned = rawSql
        .replace(/^\s*DROP\s+DATABASE\s+[^;]+;/gim, '')
        .replace(/^\s*CREATE\s+DATABASE\s+[^;]+;/gim, '')
        .replace(/^\\c\s+\S+/gim, '');

    // Split on semicolons that end a statement (ignore empty chunks)
    const statements = cleaned
        .split(/;\s*(\r?\n|$)/)
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

    let count = 0;
    for (const stmt of statements) {
        try {
            await client.query(stmt);
            count++;
        } catch (err) {
            // Surface the failing statement and re-throw
            console.error(`\n[SQL ERROR] Statement that failed:\n${stmt}\n`);
            throw err;
        }
    }
    return count;
}

/** Safely add a column to a table only if it does not already exist. */
async function addColumnIfMissing(client, table, column, definition) {
    const res = await client.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_name = $1 AND column_name = $2`,
        [table, column]
    );
    if (res.rowCount === 0) {
        await client.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        console.log(`  ✔  Column "${column}" added to "${table}".`);
    } else {
        console.log(`  –  Column "${column}" already exists in "${table}". Skipped.`);
    }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function initDb() {
    console.log('====================================================');
    console.log(' ResearchRepo — Database Initialisation');
    console.log(`  Mode   : ${isMigrate ? 'MIGRATE (add missing columns only)' : 'FRESH INIT'}`);
    console.log(`  Target : ${targetDbName}`);
    console.log('====================================================\n');

    // --- Step 1: Connect to the default `postgres` DB to check / create ours ---
    const bootstrapClient = new Client({ ...baseConfig, database: 'postgres' });
    await bootstrapClient.connect();
    console.log('[1/4] Connected to postgres (bootstrap).');

    const existing = await bootstrapClient.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [targetDbName]
    );

    if (existing.rowCount === 0) {
        console.log(`[1/4] Database "${targetDbName}" not found — creating…`);
        await bootstrapClient.query(`CREATE DATABASE "${targetDbName}"`);
        console.log(`[1/4] Database "${targetDbName}" created.\n`);
    } else {
        console.log(`[1/4] Database "${targetDbName}" already exists.\n`);
    }
    await bootstrapClient.end();

    // --- Step 2: Connect to the target database ---
    const client = new Client({ ...baseConfig, database: targetDbName });
    await client.connect();
    console.log(`[2/4] Connected to "${targetDbName}".\n`);

    try {
        if (isMigrate) {
            // ---------------------------------------------------------------
            // MIGRATE mode: only add any new columns that might be missing
            // ---------------------------------------------------------------
            console.log('[3/4] Running safe column migrations…');
            await addColumnIfMissing(client, 'users', 'admin_id_number', 'VARCHAR(100) UNIQUE');
            await addColumnIfMissing(client, 'users', 'designation',     'VARCHAR(150)');
            console.log('[3/4] Migration complete.\n');

        } else {
            // ---------------------------------------------------------------
            // FRESH INIT mode: execute full schema
            // ---------------------------------------------------------------
            const schemaPath = path.join(__dirname, '../../database/schema.sql');
            if (!fs.existsSync(schemaPath)) {
                throw new Error(`Schema file not found at: ${schemaPath}`);
            }

            let schemaSql = fs.readFileSync(schemaPath, 'utf8');

            // Inject real bcrypt hash for the seed admin account
            const hashedPassword = await bcrypt.hash('admin123', 10);
            schemaSql = schemaSql.replace('$2b$10$YourHashedPasswordHere', hashedPassword);

            console.log('[3/4] Executing schema statements…');
            const count = await runSchema(client, schemaSql);
            console.log(`[3/4] Schema applied — ${count} statement(s) executed.\n`);
        }

        // --- Step 3: Confirm tables exist ---
        console.log('[4/4] Verifying tables…');
        const tables = await client.query(
            `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
        );
        console.log(`  Tables found: ${tables.rows.map(r => r.tablename).join(', ')}`);

        // Verify the columns we care about exist
        const cols = await client.query(
            `SELECT column_name FROM information_schema.columns
             WHERE table_name = 'users'
             ORDER BY ordinal_position`
        );
        console.log(`  users columns: ${cols.rows.map(r => r.column_name).join(', ')}`);

        console.log('\n====================================================');
        console.log(' ✅  Database initialisation complete!');
        if (!isMigrate) {
            console.log('     Seed admin credentials:');
            console.log('       Email   : admin@university.edu.ng');
            console.log('       Password: admin123');
            console.log('     ⚠️  Change this password before going to production!');
        }
        console.log('====================================================\n');

    } finally {
        await client.end();
    }
}

initDb().catch(err => {
    console.error('\n[FATAL] Initialisation failed:', err.message);
    process.exit(1);
});

