import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const fullData = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        phone: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        verifiedAt: true,
        lastActiveAt: true,
        createdAt: true,
        profile: {
          include: {
            photos: { select: { url: true, order: true, isPrimary: true, createdAt: true } },
            interests: { include: { interest: { select: { name: true, category: true } } } },
            languages: { include: { language: { select: { name: true, code: true } } } },
          },
        },
        preference: true,
        subscriptions: {
          select: {
            status: true,
            startDate: true,
            endDate: true,
            plan: { select: { code: true, name: true } },
          },
        },
        payments: {
          select: {
            razorpayOrderId: true,
            amountInPaise: true,
            status: true,
            createdAt: true,
          },
        },
        eventTickets: {
          select: {
            ticketCode: true,
            ticketType: true,
            quantity: true,
            totalAmountInPaise: true,
            paymentStatus: true,
            createdAt: true,
          },
        },
        messagesSent: {
          select: {
            conversationId: true,
            type: true,
            content: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 500,
        },
        supportTickets: {
          select: {
            subject: true,
            message: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      service: "TMD — The Match Date (tmd.dizitio.com)",
      dpdpNotice: "Exported pursuant to Data Principal Right to Access under DPDP Act, 2023.",
      account: fullData,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="tmd-my-data-${user.id}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    console.error("Data export error:", error);
    return NextResponse.json(
      { error: "Failed to export personal data." },
      { status: 500 }
    );
  }
}
