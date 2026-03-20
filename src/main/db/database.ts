import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { runMigrations } from './migrations';

let db: Database.Database | null = null;

export function initDatabase(dbFilePath: string) {
  if (db) return db;

  // Ensure parent folder exists.
  // (Electron's `userData` is already created, but keep it safe.)
  fs.mkdirSync(path.dirname(dbFilePath), {
    recursive: true
  });

  db = new Database(dbFilePath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  runMigrations(db);
  return db;
}

export function getDatabase() {
  if (!db) throw new Error('Database not initialized yet.');
  return db;
}

