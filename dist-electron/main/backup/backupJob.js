"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startBackupScheduler = startBackupScheduler;
const node_cron_1 = __importDefault(require("node-cron"));
const fs_1 = __importDefault(require("fs"));
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const googleapis_1 = require("googleapis");
const database_1 = require("../db/database");
let started = false;
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
function getTimestampForFilename(d) {
    // YYYY-MM-DD_HH-mm-ss
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}
function loadServiceAccountFromEnv() {
    const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH;
    const keyJsonRaw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    try {
        if (keyPath) {
            const json = fs_1.default.readFileSync(keyPath, 'utf-8');
            return JSON.parse(json);
        }
        if (keyJsonRaw) {
            // Support either raw JSON or base64-encoded JSON.
            const trimmed = keyJsonRaw.trim();
            if (trimmed.startsWith('{'))
                return JSON.parse(trimmed);
            const asString = Buffer.from(trimmed, 'base64').toString('utf-8');
            return JSON.parse(asString);
        }
    }
    catch (e) {
        console.error('[backup] Failed to load Google service account from env:', e);
    }
    return null;
}
async function uploadToDrive(filePath, driveFolderId) {
    const serviceAccount = loadServiceAccountFromEnv();
    if (!serviceAccount)
        throw new Error('Google service account not configured.');
    const auth = new googleapis_1.google.auth.GoogleAuth({
        credentials: serviceAccount,
        scopes: [DRIVE_SCOPE]
    });
    const drive = googleapis_1.google.drive({ version: 'v3', auth: auth });
    const fileName = path_1.default.basename(filePath);
    const requestBody = {
        name: fileName,
        parents: [driveFolderId]
    };
    const media = {
        mimeType: 'application/x-sqlite3',
        body: fs_1.default.createReadStream(filePath)
    };
    await drive.files.create({
        requestBody,
        media,
        fields: 'id',
        supportsAllDrives: true,
        supportsTeamDrives: true
    });
}
async function runBackup(dbPath) {
    const driveFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
    if (!driveFolderId) {
        console.log('[backup] GOOGLE_DRIVE_FOLDER_ID not set; skipping backup.');
        return;
    }
    console.log('[backup] Starting SQLite backup...');
    // Ensure WAL is checkpointed before copying to reduce inconsistency.
    // This should be safe to call because the app is in-process and has the DB open.
    try {
        const db = (0, database_1.getDatabase)();
        db.pragma('wal_checkpoint(FULL)');
    }
    catch (e) {
        console.error('[backup] WAL checkpoint failed (continuing anyway):', e);
    }
    const ts = getTimestampForFilename(new Date());
    const tmpFile = path_1.default.join(os_1.default.tmpdir(), `pos-backup-${ts}.sqlite`);
    try {
        fs_1.default.copyFileSync(dbPath, tmpFile);
        await uploadToDrive(tmpFile, driveFolderId);
        console.log('[backup] Upload successful:', tmpFile);
    }
    finally {
        try {
            fs_1.default.unlinkSync(tmpFile);
        }
        catch {
            // ignore
        }
    }
}
function startBackupScheduler(dbPath) {
    if (started)
        return;
    started = true;
    // Run once on startup, then daily at midnight.
    void runBackup(dbPath).catch((e) => console.error('[backup] Initial run failed:', e));
    // node-cron uses standard 5-field cron by default.
    // '0 0 * * *' => every day at 00:00.
    node_cron_1.default.schedule('0 0 * * *', () => {
        void runBackup(dbPath).catch((e) => console.error('[backup] Scheduled run failed:', e));
    });
}
