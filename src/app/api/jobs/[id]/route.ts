import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { jobs, jobCrew, movers } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

// GET /api/jobs/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, parseInt(params.id)));
    if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const crew = await db.select().from(jobCrew).where(eq(jobCrew.jobId, job.id));
    return NextResponse.json({ ...job, crew });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch job" }, { status: 500 });
  }
}

// PUT /api/jobs/[id] — update job details and optionally crew
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const jobId = parseInt(params.id);

    // Update job fields
    const { crewIds, ...jobUpdates } = body;
    await db.update(jobs).set({
      ...jobUpdates,
      updatedAt: new Date().toISOString(),
    }).where(eq(jobs.id, jobId));

    // If crew was updated, replace crew assignments
    if (crewIds && Array.isArray(crewIds)) {
      await db.delete(jobCrew).where(eq(jobCrew.jobId, jobId));

      if (crewIds.length > 0) {
        const crewMovers = await db.select().from(movers).where(
          sql`${movers.id} IN (${crewIds.join(",")})`
        );

        await db.insert(jobCrew).values(
          crewMovers.map((m) => ({
            jobId,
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
    }

    const [updated] = await db.select().from(jobs).where(eq(jobs.id, jobId));
    const crew = await db.select().from(jobCrew).where(eq(jobCrew.jobId, jobId));
    return NextResponse.json({ ...updated, crew });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update job" }, { status: 500 });
  }
}

// DELETE /api/jobs/[id]
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await db.delete(jobs).where(eq(jobs.id, parseInt(params.id)));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete job" }, { status: 500 });
  }
}
