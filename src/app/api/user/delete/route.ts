import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, clearSessionCookie } from "@/lib/session";
import { prisma } from "@/lib/db";
import { UserStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== "DELETE") {
      return NextResponse.json(
        { error: "Please type DELETE to confirm permanent account deletion." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // 1. Delete authentication identities (OTP / Google links)
      await tx.authIdentity.deleteMany({
        where: { userId: user.id },
      });

      // 2. Delete push tokens, subscriptions, notifications & swipe windows
      await tx.pushToken.deleteMany({ where: { userId: user.id } });
      await tx.pushSubscription.deleteMany({ where: { userId: user.id } });
      await tx.notification.deleteMany({ where: { userId: user.id } });
      await tx.swipeWindow.deleteMany({ where: { userId: user.id } });

      // 3. Delete likes & passes involving user
      await tx.like.deleteMany({
        where: {
          OR: [{ fromUserId: user.id }, { toUserId: user.id }],
        },
      });
      await tx.pass.deleteMany({
        where: {
          OR: [{ fromUserId: user.id }, { toUserId: user.id }],
        },
      });

      // 4. Close active matches cleanly
      await tx.match.updateMany({
        where: {
          OR: [{ user1Id: user.id }, { user2Id: user.id }],
          status: "ACTIVE",
        },
        data: {
          status: "UNMATCHED",
          unmatchedById: user.id,
        },
      });

      // 5. Delete profile (cascades ProfilePhoto, ProfileInterest, ProfileLanguage) & preference
      await tx.profile.deleteMany({ where: { userId: user.id } });
      await tx.preference.deleteMany({ where: { userId: user.id } });

      // 6. Expire any active subscriptions
      await tx.subscription.updateMany({
        where: { userId: user.id, status: "ACTIVE" },
        data: { status: "EXPIRED" },
      });

      // 7. Anonymize & mark User as DELETED while preserving statutory payment/audit logs
      await tx.user.update({
        where: { id: user.id },
        data: {
          status: UserStatus.DELETED,
          phone: null,
          email: null,
          isVerified: false,
          verifiedAt: null,
        },
      });
    });

    await clearSessionCookie();

    return NextResponse.json({
      success: true,
      message:
        "Your TMD account and personal profile data have been permanently deleted.",
    });
  } catch (error: any) {
    console.error("Account deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete account. Please contact support@tmd.dizitio.com." },
      { status: 500 }
    );
  }
}
