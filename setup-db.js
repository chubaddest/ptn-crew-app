const { createClient } = require("@libsql/client");
require("dotenv").config();
const client = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });

async function setup() {
  await client.execute("CREATE TABLE IF NOT EXISTS movers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT DEFAULT '', email TEXT DEFAULT '', zone TEXT DEFAULT 'other', mobile INTEGER DEFAULT 0, tier TEXT, status TEXT DEFAULT 'orientation', orientation_step INTEGER DEFAULT 1, availability TEXT DEFAULT 'full-time', pay_rate INTEGER DEFAULT 25, rating REAL, jobs_completed INTEGER DEFAULT 0, hire_date TEXT, specialties TEXT DEFAULT '', notes TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))");
  await client.execute("CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, date TEXT NOT NULL, arrival_window TEXT DEFAULT '9-10', duration TEXT DEFAULT '3', address TEXT DEFAULT '', zone TEXT DEFAULT 'other', notes TEXT DEFAULT '', crew_pay TEXT DEFAULT '', job_rate TEXT DEFAULT '', status TEXT DEFAULT 'scheduled', gcal_event_id TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))");
  await client.execute("CREATE TABLE IF NOT EXISTS job_crew (id INTEGER PRIMARY KEY AUTOINCREMENT, job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, mover_id INTEGER NOT NULL REFERENCES movers(id) ON DELETE CASCADE, mover_name TEXT NOT NULL, mover_phone TEXT DEFAULT '', mover_email TEXT DEFAULT '', mover_pay_rate INTEGER DEFAULT 25, mover_tier TEXT, mover_zone TEXT DEFAULT 'other', mover_mobile INTEGER DEFAULT 0, notified INTEGER DEFAULT 0, confirmed_at TEXT)");
  console.log("All tables created successfully");
}
setup().catch(e => console.error(e));
