import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/* ── MOVERS ── */
export const movers = sqliteTable("movers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone").default(""),
  email: text("email").default(""),
  zone: text("zone").default("other"),
  mobile: integer("mobile", { mode: "boolean" }).default(false),
  tier: text("tier"), // "A" | "B" | null
  status: text("status").default("orientation"), // active | orientation | inactive | benched
  orientationStep: integer("orientation_step").default(1), // 1-5
  availability: text("availability").default("full-time"), // full-time | part-time | weekends | on-call
  payRate: integer("pay_rate").default(25),
  rating: real("rating"), // 0-5
  jobsCompleted: integer("jobs_completed").default(0),
  hireDate: text("hire_date"),
  specialties: text("specialties").default(""), // comma-separated: "heavy-lift,piano,assembly"
  notes: text("notes").default(""),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
});

/* ── JOBS ── */
export const jobs = sqliteTable("jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type").notNull(), // 2-man | 3-man | 4-man | assembly | delivery | pod-2 | pod-3
  date: text("date").notNull(), // YYYY-MM-DD
  arrivalWindow: text("arrival_window").default("9-10"), // "9-10", "10-11", etc.
  duration: text("duration").default("3"), // hours as string
  address: text("address").default(""),
  zone: text("zone").default("other"),
  notes: text("notes").default(""),
  crewPay: text("crew_pay").default(""), // pay per contractor for this job
  jobRate: text("job_rate").default(""), // client billing rate per hour
  status: text("status").default("scheduled"), // scheduled | in-progress | completed | cancelled
  gcalEventId: text("gcal_event_id"), // future: Google Calendar sync
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
});

/* ── JOB CREW (junction table) ── */
export const jobCrew = sqliteTable("job_crew", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  moverId: integer("mover_id")
    .notNull()
    .references(() => movers.id, { onDelete: "cascade" }),
  // Snapshot of mover data at time of assignment (in case mover data changes later)
  moverName: text("mover_name").notNull(),
  moverPhone: text("mover_phone").default(""),
  moverEmail: text("mover_email").default(""),
  moverPayRate: integer("mover_pay_rate").default(25),
  moverTier: text("mover_tier"),
  moverZone: text("mover_zone").default("other"),
  moverMobile: integer("mover_mobile", { mode: "boolean" }).default(false),
  notified: integer("notified", { mode: "boolean" }).default(false), // SMS/email sent?
  confirmedAt: text("confirmed_at"), // future: crew confirms they'll be there
});

/* ── TYPES ── */
export type Mover = typeof movers.$inferSelect;
export type NewMover = typeof movers.$inferInsert;
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type JobCrewMember = typeof jobCrew.$inferSelect;
export type NewJobCrewMember = typeof jobCrew.$inferInsert;
