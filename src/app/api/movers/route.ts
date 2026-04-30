import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { movers } from "@/db/schema";
import { eq, like, or, sql } from "drizzle-orm";

// GET /api/movers — list all movers, optional search/filter
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search");
    const status = url.searchParams.get("status");
    const tier = url.searchParams.get("tier");
    const zone = url.searchParams.get("zone");

    let query = db.select().from(movers);

    // Filters applied via where clauses
    const conditions: any[] = [];
    if (search) {
      conditions.push(
        or(
          like(movers.name, `%${search}%`),
          like(movers.phone, `%${search}%`)
        )
      );
    }
    if (status && status !== "all") {
      conditions.push(eq(movers.status, status));
    }
    if (tier && tier !== "all") {
      if (tier === "unranked") {
        conditions.push(sql`${movers.tier} IS NULL`);
      } else {
        conditions.push(eq(movers.tier, tier));
      }
    }

    const result = conditions.length > 0
      ? await query.where(sql`${conditions.map(c => sql`(${c})`).reduce((a, b) => sql`${a} AND ${b}`)}`)
      : await query;

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch movers" }, { status: 500 });
  }
}

// POST /api/movers — create a new mover
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await db.insert(movers).values({
      name: body.name,
      phone: body.phone || "",
      email: body.email || "",
      zone: body.zone || "other",
      mobile: body.mobile || false,
      tier: body.tier || null,
      status: body.status || "orientation",
      orientationStep: body.orientationStep || 1,
      availability: body.availability || "full-time",
      payRate: body.payRate || 25,
      rating: body.rating || null,
      jobsCompleted: body.jobsCompleted || 0,
      hireDate: body.hireDate || new Date().toISOString().split("T")[0],
      specialties: Array.isArray(body.specialties) ? body.specialties.join(",") : body.specialties || "",
      notes: body.notes || "",
    }).returning();

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create mover" }, { status: 500 });
  }
}
