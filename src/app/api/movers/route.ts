import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { movers } from "@/db/schema";

// GET /api/movers — return all movers, frontend handles filtering
export async function GET() {
  try {
    const result = await db.select().from(movers);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("GET /api/movers error:", error);
    return NextResponse.json({ error: "Failed to fetch movers", detail: error?.message }, { status: 500 });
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
  } catch (error: any) {
    console.error("POST /api/movers error:", error);
    return NextResponse.json({ error: "Failed to create mover", detail: error?.message }, { status: 500 });
  }
}
