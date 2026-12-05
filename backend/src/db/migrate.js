const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function ensureDatabaseExists() {
  const dbName = process.env.PGDATABASE || 'pasarsegar';
  const adminConfig = {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: 'postgres',
  };

  if (process.env.DATABASE_URL) {
    try {
      const parsed = new URL(process.env.DATABASE_URL);
      adminConfig.host = parsed.hostname;
      adminConfig.port = Number(parsed.port || 5432);
      adminConfig.user = decodeURIComponent(parsed.username || 'postgres');
      adminConfig.password = decodeURIComponent(parsed.password || 'postgres');
    } catch (_) {
      // Fallback to PG* env vars
    }
  }

  const client = new Client(adminConfig);
  try {
    await client.connect();
    const check = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (check.rowCount === 0) {
      const safeName = dbName.replace(/[^a-zA-Z0-9_]/g, '');
      await client.query(`CREATE DATABASE "${safeName}"`);
      console.log(`Database "${safeName}" created.`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } catch (err) {
    console.warn('Could not auto-create database (may already exist or lack CREATEDB):', err.message);
  } finally {
    await client.end().catch(() => {});
  }
}

async function runMigration() {
  await ensureDatabaseExists();
  const { pool } = require('../config/db');
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('Running PasarSegar PostgreSQL schema migration...');
  await pool.query(sql);
  console.log('Migration completed successfully.');
  await pool.end();
}

if (require.main === module) {
  runMigration().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { runMigration };
