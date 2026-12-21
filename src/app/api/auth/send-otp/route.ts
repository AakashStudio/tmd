import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendOtpSchema, formatZodError, normalizeAuthIdentifier } from "@/lib/validation";
import { generateNumericOtp, hashOtp } from "@/lib/auth-crypto";
import { checkOtpRateLimit } from "@/lib/rate-limiter";
import { config } from "@/lib/config";
import { AuthProvider } from "@prisma/client";
import { isTestIdentifier, TEST_MASTER_OTP, ensureTestProfile } from "@/lib/test-accounts";
import { sendWhatsAppOtp } from "@/lib/whatsapp-otp";
import { sendEmail } from "@/lib/email";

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
    const normalizedIdentifier = normalizeAuthIdentifier(provider, identifier);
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
          ? {
              OR: [
                { phone: normalizedIdentifier },
                { phone: `+91${normalizedIdentifier}` },
              ],
            }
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

    let channel = "DEV";

    if (!isTest) {
      if (provider === "PHONE_OTP") {
        const waResult = await sendWhatsAppOtp(normalizedIdentifier, rawOtp);
        if (waResult.ok) {
          channel = "WHATSAPP";
        } else if (waResult.reason === "NOT_ON_WHATSAPP") {
          return NextResponse.json(
            { error: "This number is not on WhatsApp. Please enter a WhatsApp-active number or Continue with Google." },
            { status: 400 }
          );
        } else if (!isDev) {
          return NextResponse.json(
            {
              error:
                waResult.reason === "SEND_FAILED"
                  ? waResult.message || "Failed to send WhatsApp OTP. Please try again or Continue with Google."
                  : "WhatsApp OTP sender is currently offline. Please try again in a moment or Continue with Google.",
            },
            { status: 503 }
          );
        }
      } else if (provider === "EMAIL_OTP") {
        const hasSmtp = Boolean(
          (process.env.SMTP_USER || process.env.GMAIL_USER) &&
          (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)
        );
        const sent = hasSmtp
          ? await sendEmail({
              to: normalizedIdentifier,
              subject: `${rawOtp} is your TMD verification code`,
              html: `<div style="font-family:sans-serif;padding:20px;background:#0a0a0c;color:#fff;border-radius:12px;"><h2 style="color:#FFC629;margin:0 0 8px;">TMD — The Match Date</h2><p>Your login verification code is:</p><div style="font-size:28px;font-weight:900;letter-spacing:6px;color:#FFC629;margin:14px 0;">${rawOtp}</div><p style="color:#a1a1aa;font-size:12px;">Valid for 5 minutes. Do not share this code.</p></div>`,
              text: `Your TMD verification code is ${rawOtp}. Valid for 5 minutes.`,
            })
          : false;
        if (sent) {
          channel = "EMAIL";
        } else if (!isDev) {
          return NextResponse.json(
            { error: "Email OTP is not configured on the server. Please use WhatsApp OTP or Continue with Google." },
            { status: 503 }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      channel,
      message:
        channel === "WHATSAPP"
          ? `OTP sent on WhatsApp to ${identifier}`
          : `OTP sent successfully to ${identifier}`,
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
