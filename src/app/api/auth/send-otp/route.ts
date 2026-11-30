import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendOtpSchema, formatZodError } from "@/lib/validation";
import { generateNumericOtp, hashOtp } from "@/lib/auth-crypto";
import { checkOtpRateLimit } from "@/lib/rate-limiter";
import { config } from "@/lib/config";
import { AuthProvider } from "@prisma/client";
import { isTestIdentifier, TEST_MASTER_OTP, ensureTestProfile } from "@/lib/test-accounts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = sendOtpSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: formatZodError(parseResult.error) },
        { status: 400 }
      );
    }

    const { provider, identifier } = parseResult.data;
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const isTest = isTestIdentifier(normalizedIdentifier);

    // 1. Rate Limiting & Resend Throttling (bypassed for official QA test credentials)
    if (!isTest) {
      const rateLimit = checkOtpRateLimit(normalizedIdentifier);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { error: rateLimit.reason, retryAfterSeconds: rateLimit.retryAfterSeconds },
          { status: 429 }
        );
      }
    }

    // 2. Generate and hash OTP (fixed master OTP 123456 for test reviewer accounts)
    const rawOtp = isTest ? TEST_MASTER_OTP : generateNumericOtp();
    const otpHash = await hashOtp(rawOtp);
    const otpExpiresAt = isTest
      ? new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours for review stability
      : new Date(Date.now() + 5 * 60 * 1000); // 5 minutes standard

    // 3. Find or create User placeholder for this identity
    const existingIdentity = await prisma.authIdentity.findUnique({
      where: {
        provider_identifier: {
          provider: provider as AuthProvider,
          identifier: normalizedIdentifier,
        },
      },
      include: { user: true },
    });

    let userId: string;

    if (existingIdentity) {
      userId = existingIdentity.userId;
      // Update identity with new OTP hash, reset attempts count
      await prisma.authIdentity.update({
        where: { id: existingIdentity.id },
        data: {
          otpCodeHash: otpHash,
          otpExpiresAt,
          attemptsCount: 0,
          lastSentAt: new Date(),
        },
      });
    } else {
      // Check if a user already exists with this phone/email
      const existingUser = await prisma.user.findFirst({
        where: provider === "PHONE_OTP"
          ? { phone: normalizedIdentifier }
          : { email: normalizedIdentifier },
      });

      if (existingUser) {
        userId = existingUser.id;
        await prisma.authIdentity.create({
          data: {
            userId: existingUser.id,
            provider: provider as AuthProvider,
            identifier: normalizedIdentifier,
            otpCodeHash: otpHash,
            otpExpiresAt,
            attemptsCount: 0,
            lastSentAt: new Date(),
          },
        });
      } else {
        // Create user record
        const newUser = await prisma.user.create({
          data: {
            phone: provider === "PHONE_OTP" ? normalizedIdentifier : null,
            email: provider === "EMAIL_OTP" ? normalizedIdentifier : null,
            authIdentities: {
              create: {
                provider: provider as AuthProvider,
                identifier: normalizedIdentifier,
                otpCodeHash: otpHash,
                otpExpiresAt,
                attemptsCount: 0,
                lastSentAt: new Date(),
              },
            },
          },
        });
        userId = newUser.id;

        // Assign default Free plan
        const freePlan = await prisma.plan.findUnique({
          where: { code: "FREE" },
        });

        if (freePlan) {
          await prisma.subscription.create({
            data: {
              userId: newUser.id,
              planId: freePlan.id,
              status: "ACTIVE",
              startDate: new Date(),
              endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Default 1 year baseline
            },
          });
        }
      }
    }

    // For test reviewer accounts, ensure a completed approved profile exists
    if (isTest && userId) {
      await ensureTestProfile(userId);
    }

    // In development, DEMO_MODE, or for QA test accounts, return devOtp for immediate client testing
    const isDev = !config.app.isProduction || process.env.DEMO_MODE === "true";
    if (isDev || isTest) {
      console.log(`[TEST/DEV] OTP for ${normalizedIdentifier}: ${rawOtp}`);
    }

    return NextResponse.json({
      success: true,
      message: `OTP sent successfully to ${identifier}`,
      // Include devOtp in dev, demo mode, or test accounts
      ...((isDev || isTest) ? { devOtp: rawOtp } : {}),
    });
  } catch (error) {
    console.error("Error in /api/auth/send-otp:", error);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
