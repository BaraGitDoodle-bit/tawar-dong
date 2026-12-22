-- Referensi saja (bukan file deploy). Tabel dibuat otomatis oleh server/lib.js (CREATE TABLE IF NOT EXISTS) di request pertama.
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, code TEXT NOT NULL, diff TEXT NOT NULL, pid TEXT NOT NULL,
     created_at INTEGER NOT NULL, used_at INTEGER, result TEXT);
CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, name TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS scores (code TEXT NOT NULL, diff TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL,
     pct INTEGER NOT NULL, title TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (code, diff, pid));
CREATE INDEX IF NOT EXISTS scores_rank ON scores (code, diff, pct DESC, created_at);
CREATE TABLE IF NOT EXISTS duels (id TEXT PRIMARY KEY, code TEXT NOT NULL, diff TEXT NOT NULL, parent TEXT,
     host_pid TEXT NOT NULL, host_name TEXT NOT NULL, host TEXT NOT NULL,
     guest_pid TEXT, guest_name TEXT, guest TEXT, created_at INTEGER NOT NULL, finished_at INTEGER);
CREATE TABLE IF NOT EXISTS ai_lines (key TEXT PRIMARY KEY, status TEXT NOT NULL, pack TEXT, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ai_rate (minute INTEGER PRIMARY KEY, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ai_flight (id TEXT PRIMARY KEY, started INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL);
