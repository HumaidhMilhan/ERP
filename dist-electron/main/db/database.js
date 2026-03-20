"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = initDatabase;
exports.getDatabase = getDatabase;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const migrations_1 = require("./migrations");
let db = null;
function initDatabase(dbFilePath) {
    if (db)
        return db;
    // Ensure parent folder exists.
    // (Electron's `userData` is already created, but keep it safe.)
    fs_1.default.mkdirSync(path_1.default.dirname(dbFilePath), {
        recursive: true
    });
    db = new better_sqlite3_1.default(dbFilePath);
    db.pragma('foreign_keys = ON');
    db.pragma('journal_mode = WAL');
    (0, migrations_1.runMigrations)(db);
    return db;
}
function getDatabase() {
    if (!db)
        throw new Error('Database not initialized yet.');
    return db;
}
