import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { movers } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET /api/movers/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const result = await db.select().from(movers).where(eq(movers.id, parseInt(params.id)));
    if (result.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(result[0]);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch mover" }, { status: 500 });
  }
}

// PUT /api/movers/[id] — update mover
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const updates: any = { ...body, updatedAt: new Date().toISOString() };
    if (Array.isArray(updates.specialties)) {
      updates.specialties = updates.specialties.join(",");
    }
    const result = await db.update(movers).set(updates).where(eq(movers.id, parseInt(params.id))).returning();
    if (result.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(result[0]);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update mover" }, { status: 500 });
  }
}

// DELETE /api/movers/[id]
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await db.delete(movers).where(eq(movers.id, parseInt(params.id)));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete mover" }, { status: 500 });
  }
}
