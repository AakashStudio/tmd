import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/db";
import { createSessionToken } from "@/lib/auth-crypto";
import { config } from "@/lib/config";
import { AuthProvider } from "@prisma/client";

const STATE_SECRET = new TextEncoder().encode(config.auth.sessionSecret);
let googleEnumEnsured = false;

async function ensureGoogleAuthProviderEnum() {
  if (googleEnumEnsured) return;
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TYPE "AuthProvider" ADD VALUE IF NOT EXISTS 'GOOGLE'`
    );
    googleEnumEnsured = true;
  } catch (err) {
    // Log but continue — enum value may already exist or DB user may lack DDL privileges
    console.warn("Could not auto-ensure AuthProvider.GOOGLE enum:", err);
  }
}

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  id_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfo {
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  email_verified?: boolean;
}

function buildAndroidHandoffResponse(query: string): NextResponse {
  const customSchemeUrl = `tmd://auth?${query}`;
  const intentUrl = `intent://auth?${query}#Intent;scheme=tmd;package=com.tmd.thematchdate;end`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Returning to TMD...</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#08080b;color:#fff;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
    .card{max-width:340px;width:100%;background:#121218;border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:28px 20px}
    .btn{display:inline-block;margin-top:18px;background:#FFC629;color:#0a0a0c;font-weight:800;text-decoration:none;padding:14px 24px;border-radius:999px;font-size:15px}
    p{color:#a1a1aa;font-size:13px;line-height:1.5;margin:8px 0 0}
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin:0;color:#FFC629">Signed in to TMD</h2>
    <p>Returning automatically to The Match Date app...</p>
    <a class="btn" href=${JSON.stringify(customSchemeUrl)}>Open TMD App</a>
  </div>
  <script>
    (function () {
      var intentUrl = ${JSON.stringify(intentUrl)};
      var schemeUrl = ${JSON.stringify(customSchemeUrl)};
      try { window.location.replace(intentUrl); } catch (e) {}
      setTimeout(function () {
        try { window.location.href = schemeUrl; } catch (e) {}
      }, 350);
    })();
  </script>
</body>
</html>`;

  const response = new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
  response.cookies.set("g_oauth_state", "", {
    httpOnly: true,
    secure: config.app.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

function redirectError(baseUrl: string, platform: string, code: string) {
  if (platform === "android") {
    return buildAndroidHandoffResponse(`error=${encodeURIComponent(code)}`);
  }
  return NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent(code)}`, baseUrl));
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "tmd.dizitio.com";
  const protocol = req.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || `${protocol}://${host}`;

  let platform = "web";
  let stateValid = false;

  if (state) {
    try {
      const verified = await jwtVerify(state, STATE_SECRET, { algorithms: ["HS256"] });
      if (verified.payload?.platform === "android") {
        platform = "android";
      }
      stateValid = true;
    } catch {
      const storedState = req.cookies.get("g_oauth_state")?.value;
      if (storedState && storedState === state) {
        stateValid = true;
      }
    }
  }

  if (error) {
    console.error("Google OAuth error from provider:", error);
    return redirectError(baseUrl, platform, error);
  }

  if (!code || !state) {
    return redirectError(baseUrl, platform, "missing_oauth_params");
  }

  if (!stateValid) {
    console.error("Google OAuth state mismatch or expired");
    return redirectError(baseUrl, platform, "invalid_state");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error("Google OAuth credentials missing on server");
    return redirectError(baseUrl, platform, "google_not_configured");
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  try {
    // 1. Exchange authorization code for access token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      console.error("Failed to exchange Google OAuth code:", errBody);
      return redirectError(baseUrl, platform, "token_exchange_failed");
    }

    const tokenData: GoogleTokenResponse = await tokenRes.json();
    if (!tokenData.access_token) {
      return redirectError(baseUrl, platform, "no_access_token");
    }

    // 2. Fetch Google user profile
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!profileRes.ok) {
      console.error("Failed to fetch Google userinfo:", await profileRes.text());
      return redirectError(baseUrl, platform, "profile_fetch_failed");
    }

    const googleUser: GoogleUserInfo = await profileRes.json();

    if (!googleUser.email) {
      return redirectError(baseUrl, platform, "no_email_returned");
    }

    const email = googleUser.email.toLowerCase().trim();

    // Ensure PostgreSQL AuthProvider enum includes 'GOOGLE' (self-heals unmigrated prod DBs)
    await ensureGoogleAuthProviderEnum();

    // 3. Find or Create User in Database
    let identity = await prisma.authIdentity.findUnique({
      where: {
        provider_identifier: {
          provider: AuthProvider.GOOGLE,
          identifier: email,
        },
      },
      include: {
        user: {
          include: {
            profile: true,
          },
        },
      },
    });

    let user;

    if (identity) {
      user = identity.user;
      await prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      });
    } else {
      user = await prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      });

      if (user) {
        await prisma.authIdentity.create({
          data: {
            userId: user.id,
            provider: AuthProvider.GOOGLE,
            identifier: email,
          },
        });
        await prisma.user.update({
          where: { id: user.id },
          data: { lastActiveAt: new Date() },
        });
      } else {
        user = await prisma.user.create({
          data: {
            email,
            isVerified: Boolean(googleUser.email_verified),
            verifiedAt: googleUser.email_verified ? new Date() : null,
            authIdentities: {
              create: {
                provider: AuthProvider.GOOGLE,
                identifier: email,
              },
            },
          },
          include: { profile: true },
        });
        const freePlan = await prisma.plan.findUnique({ where: { code: "FREE" } });
        if (freePlan) {
          await prisma.subscription.create({
            data: {
              userId: user.id,
              planId: freePlan.id,
              status: "ACTIVE",
              startDate: new Date(),
              endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            },
          }).catch(() => null);
        }
      }
    }

    // 4. Create Session Token
    const sessionToken = await createSessionToken({
      userId: user.id,
      role: user.role,
      status: user.status,
    });

    // 5. Build Redirect / Handoff response
    if (platform === "android") {
      return buildAndroidHandoffResponse(
        `token=${encodeURIComponent(sessionToken)}&hasProfile=${Boolean(user.profile)}`
      );
    }

    const targetUrl = new URL("/", baseUrl);
    const response = NextResponse.redirect(targetUrl);

    response.cookies.set(config.auth.cookieName, sessionToken, {
      httpOnly: true,
      secure: config.app.isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: config.auth.sessionTtlSeconds,
    });

    response.cookies.set("g_oauth_state", "", {
      httpOnly: true,
      secure: config.app.isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (err) {
    console.error("Unexpected error during Google OAuth callback:", err);
    return redirectError(baseUrl, platform, "oauth_internal_error");
  }
}
