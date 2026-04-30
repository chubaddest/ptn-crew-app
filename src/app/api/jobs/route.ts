import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { jobs, jobCrew, movers } from "@/db/schema";
import { eq, gte, sql } from "drizzle-orm";

// GET /api/jobs — list jobs, optional date filter
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const from = url.searchParams.get("from"); // YYYY-MM-DD
    const status = url.searchParams.get("status");

    let allJobs;
    if (from) {
      allJobs = await db.select().from(jobs).where(gte(jobs.date, from)).orderBy(jobs.date);
    } else {
      allJobs = await db.select().from(jobs).orderBy(jobs.date);
    }

    // Attach crew to each job
    const jobsWithCrew = await Promise.all(
      allJobs.map(async (job) => {
        const crew = await db.select().from(jobCrew).where(eq(jobCrew.jobId, job.id));
        return {
          ...job,
          crew: crew.map((c) => ({
            id: c.moverId,
            name: c.moverName,
            phone: c.moverPhone,
            email: c.moverEmail,
            payRate: c.moverPayRate,
            tier: c.moverTier,
            zone: c.moverZone,
            mobile: c.moverMobile,
            notified: c.notified,
          })),
        };
      })
    );

    return NextResponse.json(jobsWithCrew);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch jobs" }, { status: 500 });
  }
}

// POST /api/jobs — create job with crew assignment
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Create the job
    const [job] = await db.insert(jobs).values({
      type: body.type,
      date: body.date,
      arrivalWindow: body.arrivalWindow || "9-10",
      duration: body.duration || "3",
      address: body.address || "",
      zone: body.zone || "other",
      notes: body.notes || "",
      crewPay: body.crewPay || "",
      jobRate: body.jobRate || "",
      status: "scheduled",
    }).returning();

    // Assign crew (snapshot mover data at time of booking)
    if (body.crewIds && body.crewIds.length > 0) {
      const crewMovers = await db.select().from(movers).where(
        sql`${movers.id} IN (${body.crewIds.join(",")})`
      );

      await db.insert(jobCrew).values(
        crewMovers.map((m) => ({
          jobId: job.id,
          moverId: m.id,
          moverName: m.name,
          moverPhone: m.phone || "",
          moverEmail: m.email || "",
          moverPayRate: m.payRate || 25,
          moverTier: m.tier,
          moverZone: m.zone || "other",
          moverMobile: m.mobile || false,
        }))
      );
    }

    // Return job with crew
    const crew = await db.select().from(jobCrew).where(eq(jobCrew.jobId, job.id));

    return NextResponse.json({
      ...job,
      crew: crew.map((c) => ({
        id: c.moverId,
        name: c.moverName,
        phone: c.moverPhone,
        email: c.moverEmail,
        payRate: c.moverPayRate,
        tier: c.moverTier,
        zone: c.moverZone,
        mobile: c.moverMobile,
      })),
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create job" }, { status: 500 });
  }
}
