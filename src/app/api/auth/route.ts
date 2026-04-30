import { NextRequest, NextResponse } from "next/server";

// POST /api/auth — simple PIN-based auth
export async function POST(req: NextRequest) {
  try {
    const { pin } = await req.json();

    if (pin === process.env.OWNER_PIN) {
      return NextResponse.json({ role: "owner", authenticated: true });
    }

    if (pin === process.env.CREW_LEAD_PIN) {
      return NextResponse.json({ role: "crew-lead", authenticated: true });
    }

    return NextResponse.json({ error: "Invalid PIN" }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ error: "Auth failed" }, { status: 500 });
  }
}
