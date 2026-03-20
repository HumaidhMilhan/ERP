import cron from 'node-cron';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { google } from 'googleapis';
import { getDatabase } from '../db/database';

let started = false;

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

function getTimestampForFilename(d: Date) {
  // YYYY-MM-DD_HH-mm-ss
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

function loadServiceAccountFromEnv(): any | null {
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH;
  const keyJsonRaw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;

  try {
    if (keyPath) {
      const json = fs.readFileSync(keyPath, 'utf-8');
      return JSON.parse(json);
    }

    if (keyJsonRaw) {
      // Support either raw JSON or base64-encoded JSON.
      const trimmed = keyJsonRaw.trim();
      if (trimmed.startsWith('{')) return JSON.parse(trimmed);
      const asString = Buffer.from(trimmed, 'base64').toString('utf-8');
      return JSON.parse(asString);
    }
  } catch (e) {
    console.error('[backup] Failed to load Google service account from env:', e);
  }

  return null;
}

async function uploadToDrive(filePath: string, driveFolderId: string) {
  const serviceAccount = loadServiceAccountFromEnv();
  if (!serviceAccount) throw new Error('Google service account not configured.');

  const auth = new google.auth.GoogleAuth({
    credentials: serviceAccount,
    scopes: [DRIVE_SCOPE]
  });

  const drive = google.drive({ version: 'v3', auth: auth as any });

  const fileName = path.basename(filePath);
  const requestBody: any = {
    name: fileName,
    parents: [driveFolderId]
  };

  const media = {
    mimeType: 'application/x-sqlite3',
    body: fs.createReadStream(filePath)
  };

  await drive.files.create({
    requestBody,
    media,
    fields: 'id',
    supportsAllDrives: true,
    supportsTeamDrives: true
  });
}

async function runBackup(dbPath: string) {
  const driveFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!driveFolderId) {
    console.log('[backup] GOOGLE_DRIVE_FOLDER_ID not set; skipping backup.');
    return;
  }

  console.log('[backup] Starting SQLite backup...');

  // Ensure WAL is checkpointed before copying to reduce inconsistency.
  // This should be safe to call because the app is in-process and has the DB open.
  try {
    const db = getDatabase();
    db.pragma('wal_checkpoint(FULL)');
  } catch (e) {
    console.error('[backup] WAL checkpoint failed (continuing anyway):', e);
  }

  const ts = getTimestampForFilename(new Date());
  const tmpFile = path.join(os.tmpdir(), `pos-backup-${ts}.sqlite`);

  try {
    fs.copyFileSync(dbPath, tmpFile);
    await uploadToDrive(tmpFile, driveFolderId);
    console.log('[backup] Upload successful:', tmpFile);
  } finally {
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      // ignore
    }
  }
}

export function startBackupScheduler(dbPath: string) {
  if (started) return;
  started = true;

  // Run once on startup, then daily at midnight.
  void runBackup(dbPath).catch((e) => console.error('[backup] Initial run failed:', e));

  // node-cron uses standard 5-field cron by default.
  // '0 0 * * *' => every day at 00:00.
  cron.schedule('0 0 * * *', () => {
    void runBackup(dbPath).catch((e) => console.error('[backup] Scheduled run failed:', e));
  });
}

