import * as SQLite from "expo-sqlite";

const DB_NAME = "tally_local.db";
let dbInstance: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase | null {
  try {
    if (!dbInstance) {
      dbInstance = SQLite.openDatabaseSync(DB_NAME);
      dbInstance.execSync(
        `CREATE TABLE IF NOT EXISTS app_kv (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );`
      );
    }
    return dbInstance;
  } catch {
    return null;
  }
}

export function readLocalFlag(key: string): string | null {
  try {
    const db = getDb();
    if (!db) return null;
    const row = db.getFirstSync<{ value: string }>(
      "SELECT value FROM app_kv WHERE key = ?",
      [key]
    );
    return row?.value ?? null;
  } catch {
    return null;
  }
}

export function writeLocalFlag(key: string, value: string): void {
  try {
    const db = getDb();
    if (!db) return;
    db.runSync(
      "INSERT OR REPLACE INTO app_kv (key, value) VALUES (?, ?)",
      [key, value]
    );
  } catch {
    // Non-fatal fallback
  }
}
