/**
 * Local SQLite schema (expo-sqlite) for offline-first job-site capture.
 * Photos, voice memos, and timer sessions commit locally first and sync
 * automatically when cell reception returns.
 */
export const LOCAL_SQLITE_MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS local_jobs (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    client_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    tax_rate_bps INTEGER NOT NULL DEFAULT 0,
    tax_mode TEXT NOT NULL DEFAULT 'materials_only',
    discount_cents INTEGER NOT NULL DEFAULT 0,
    share_token TEXT,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS local_evidence (
    id TEXT PRIMARY KEY NOT NULL,
    job_id TEXT NOT NULL,
    type TEXT NOT NULL,
    local_uri TEXT,
    storage_key TEXT,
    sync_status TEXT NOT NULL DEFAULT 'queued_offline',
    pricing_mode TEXT NOT NULL DEFAULT 'pass_through',
    markup_pct REAL NOT NULL DEFAULT 0,
    privacy_locked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS local_line_items (
    id TEXT PRIMARY KEY NOT NULL,
    job_id TEXT NOT NULL,
    evidence_id TEXT,
    section TEXT NOT NULL,
    description TEXT NOT NULL,
    raw_description TEXT,
    quantity REAL NOT NULL,
    unit TEXT NOT NULL,
    cost_cents INTEGER NOT NULL,
    markup_pct REAL NOT NULL DEFAULT 0,
    override_unit_cents INTEGER,
    taxable INTEGER NOT NULL DEFAULT 1,
    excluded INTEGER NOT NULL DEFAULT 0,
    show_proof_to_client INTEGER NOT NULL DEFAULT 1,
    confidence_score REAL NOT NULL DEFAULT 1.0,
    sort_order INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE TABLE IF NOT EXISTS upload_queue (
    id TEXT PRIMARY KEY NOT NULL,
    evidence_id TEXT NOT NULL,
    job_id TEXT NOT NULL,
    media_type TEXT NOT NULL,
    local_uri TEXT NOT NULL,
    retry_count INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL
  );`
];
