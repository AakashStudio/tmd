import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-session";
import {
  connectWhatsApp,
  connectWhatsAppWithPairingCode,
  disconnectWhatsApp,
  ensureWhatsAppAutoStart,
  getWhatsAppStatus,
} from "@/lib/whatsapp-otp";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await getAdminUser(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized admin access" }, { status: 401 });
  }

  await ensureWhatsAppAutoStart();
  return NextResponse.json(getWhatsAppStatus());
}

export async function POST(req: NextRequest) {
  const admin = await getAdminUser(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized admin access" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  if (action === "connect") {
    const status = await connectWhatsApp();
    return NextResponse.json(status);
  }

  if (action === "pairing") {
    const status = await connectWhatsAppWithPairingCode(String(body?.phoneNumber || ""));
    return NextResponse.json(status);
  }

  if (action === "disconnect") {
    const status = await disconnectWhatsApp();
    return NextResponse.json(status);
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
