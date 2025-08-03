#!/usr/bin/env node

/**
 * Database Migration Script
 * Runs SQL migration files against the database
 */

import fs from 'fs';
import path from 'path';
import { Pool } from '@neondatabase/serverless';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is required');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runMigration(migrationFile) {
  console.log(`\n🔄 Running migration: ${migrationFile}`);
  
  try {
    const migrationPath = path.join(__dirname, '..', 'migrations', migrationFile);
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    // Split by semicolon and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));
    
    console.log(`📝 Executing ${statements.length} SQL statements...`);
    
    for (const statement of statements) {
      if (statement.trim()) {
        await pool.query(statement);
      }
    }
    
    console.log(`✅ Migration completed: ${migrationFile}`);
    
  } catch (error) {
    console.error(`❌ Migration failed: ${migrationFile}`);
    console.error('Error:', error.message);
    throw error;
  }
}

async function main() {
  console.log('🚀 Starting database migration...');
  console.log(`📍 Database: ${process.env.DATABASE_URL.split('@')[1]?.split('/')[0] || 'Unknown'}`);
  
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
    
    // Get migration files
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();
    
    if (migrationFiles.length === 0) {
      console.log('ℹ️  No migration files found');
      return;
    }
    
    console.log(`📋 Found ${migrationFiles.length} migration(s):`);
    migrationFiles.forEach(file => console.log(`   - ${file}`));
    
    // Run migrations
    for (const file of migrationFiles) {
      await runMigration(file);
    }
    
    console.log('\n🎉 All migrations completed successfully!');
    
  } catch (error) {
    console.error('\n💥 Migration process failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Handle script arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Database Migration Script

Usage: node scripts/run-migration.js

Environment Variables:
  DATABASE_URL    PostgreSQL connection string (required)

Examples:
  npm run migrate
  node scripts/run-migration.js
  `);
  process.exit(0);
}

// Run the migration
main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});