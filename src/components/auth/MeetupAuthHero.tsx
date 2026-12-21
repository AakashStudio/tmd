"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthModal } from "./AuthModal";
import { useAuth } from "@/hooks/useAuth";
import { X, ShieldAlert, ArrowRight, Sparkles } from "lucide-react";

interface MeetupAuthHeroProps {
  onSuccess: (hasProfile: boolean) => void;
}

export const MeetupAuthHero: React.FC<MeetupAuthHeroProps> = ({ onSuccess }) => {
  const { verifyOtp } = useAuth();
  const [authMode, setAuthMode] = useState<"PHONE" | "EMAIL" | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorType, setAuthErrorType] = useState<"CONSENT" | "OAUTH" | null>(null);
  const [pendingConsentAction, setPendingConsentAction] = useState<"GOOGLE" | "PHONE" | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Check URL query parameters for auth_error on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errorParam = params.get("auth_error");
      if (errorParam) {
        setAuthErrorType("OAUTH");
        if (errorParam === "google_not_configured") {
          setAuthError(
            "Google Login credentials need to be configured on the server. Use Phone/Email OTP or Instant Demo Login below."
          );
        } else if (errorParam === "access_denied") {
          setAuthError("Google Sign-In was cancelled. Please try again or use Phone/Email OTP.");
        } else {
          setAuthError(`Sign-in error (${errorParam}). Please try again or enter with Instant Demo Account.`);
        }
      }
    }
  }, []);

  const dismissError = () => {
    setAuthError(null);
    setAuthErrorType(null);
    setPendingConsentAction(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("auth_error");
      window.history.replaceState({}, "", url.pathname);
    }
  };

  const handleGoogleSignIn = () => {
    if (!consentAccepted) {
      setAuthErrorType("CONSENT");
      setPendingConsentAction("GOOGLE");
      setAuthError("Please confirm you are 18+ and agree to our Terms & Privacy Policy before continuing with Google.");
      return;
    }
    setIsGoogleLoading(true);
    setAuthError(null);
    setAuthErrorType(null);
    window.location.replace("/api/auth/google");
  };

  const handlePhoneSignInClick = () => {
    if (!consentAccepted) {
      setAuthErrorType("CONSENT");
      setPendingConsentAction("PHONE");
      setAuthError("Please confirm you are 18+ and agree to our Terms & Privacy Policy before continuing.");
      return;
    }
    setAuthError(null);
    setAuthErrorType(null);
    setAuthMode("PHONE");
  };

  const handleConfirmConsentAndContinue = () => {
    const action = pendingConsentAction;
    setConsentAccepted(true);
    setAuthError(null);
    setAuthErrorType(null);
    setPendingConsentAction(null);
    if (action === "PHONE") {
      setAuthMode("PHONE");
    } else {
      setIsGoogleLoading(true);
      window.location.replace("/api/auth/google");
    }
  };

  const handleInstantDemoLogin = async () => {
    try {
      setIsDemoLoading(true);
      setConsentAccepted(true);
      setAuthError(null);
      setAuthErrorType(null);
      const res = await verifyOtp("PHONE_OTP", "9876543210", "123456");
      onSuccess(Boolean(res?.hasProfile));
    } catch (err: any) {
      setAuthErrorType("OAUTH");
      setAuthError(err?.message || "Could not sign in to Demo Account.");
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#121110] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-2xl relative box-border overflow-hidden flex flex-col justify-between select-none">
      {/* Top Background Artwork Header (wider & taller framing, centered brand pill) */}
      <div className="relative w-full h-[410px] sm:h-[430px] flex flex-col items-center justify-end pb-5 overflow-hidden">
        {/* Cinematic TMD Date Hero Artwork */}
        <div
          className="absolute inset-0 bg-cover bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('/images/tmd-auth-hero.jpg')`,
            backgroundPosition: "center 22%",
            backgroundSize: "cover",
          }}
        />

        {/* Smooth 60% dark canvas gradients */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#121110]/70 via-[#121110]/25 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#121110] via-[#121110]/85 to-transparent pointer-events-none" />

        {/* Centrally Aligned TMD Brand Pill */}
        <div className="relative z-10 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#1A1816]/90 backdrop-blur-md border border-[#35322d] shadow-lg">
          <div className="w-9 h-9 rounded-xl bg-[#FFC629] flex items-center justify-center shadow-sm shrink-0">
            <svg className="w-5 h-5 text-[#121110] fill-current" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <div className="flex flex-col text-left">
            <span className="text-base font-extrabold tracking-tight text-[#F5F4F2] leading-tight">
              The Match Date
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-[#FFC629] leading-tight">
              India&apos;s Curated Dating &amp; Mixers
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Content & Action Section */}
      <div className="relative z-10 px-6 pb-8 pt-2 flex flex-col justify-end space-y-5 bg-[#121110]">
        {/* Auth Error Notification Banner */}
        {authError && (
          <div className="p-4 rounded-2xl bg-[#24211E] border border-[#FFC629]/45 text-xs flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-[#FFC629] font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{authErrorType === "CONSENT" ? "18+ Confirmation Required" : "Sign-In Notice"}</span>
              </div>
              <button
                type="button"
                onClick={dismissError}
                className="text-[#959088] hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="leading-relaxed text-[#C9C6C1] text-xs">{authError}</p>
            {authErrorType === "CONSENT" ? (
              <button
                type="button"
                onClick={handleConfirmConsentAndContinue}
                className="self-start inline-flex items-center gap-1.5 text-xs font-bold text-[#FFC629] hover:text-[#FFE382] underline underline-offset-4 cursor-pointer"
              >
                {pendingConsentAction === "PHONE"
                  ? "I confirm 18+ & Continue with Phone / Email"
                  : "I confirm 18+ & Continue with Google"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleInstantDemoLogin}
                  disabled={isDemoLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFC629] text-[#121110] text-xs font-extrabold hover:bg-[#ffcf47] transition cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isDemoLoading ? "Entering..." : "Enter Instant Demo Account"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dismissError();
                    setConsentAccepted(true);
                    setAuthMode("PHONE");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#FFC629] hover:underline cursor-pointer"
                >
                  Try WhatsApp / Email OTP <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Centrally Aligned Headline & Tagline */}
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#F5F4F2] tracking-[-0.02em] leading-tight">
            Sign in to TMD
          </h1>
          <p className="text-xs text-[#C9C6C1] font-normal">
            Real Dates. Real Chemistry.
          </p>
        </div>

        {/* 60-30-10 Action Buttons */}
        <div className="space-y-3 w-full">
          {/* 30% High-Contrast Warm Ivory Google CTA */}
          <button
            type="button"
            disabled={isGoogleLoading || isDemoLoading}
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-full bg-[#F5F4F2] hover:bg-white text-[#121110] text-sm font-extrabold transition-all shadow-md active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {isGoogleLoading ? (
              <div className="w-4 h-4 border-2 border-[#121110] border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span className="whitespace-nowrap">
              {isGoogleLoading ? "Connecting with Google..." : "Continue with Google"}
            </span>
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-[#2e2c28]" />
            <span className="text-[10px] font-semibold tracking-widest text-[#959088] uppercase">
              OR WHATSAPP OTP SIGN IN
            </span>
            <div className="h-px flex-1 bg-[#2e2c28]" />
          </div>

          {/* 10% Gold Primary Phone / Email OTP Button */}
          <button
            type="button"
            onClick={handlePhoneSignInClick}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-full bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-sm font-extrabold tracking-normal transition-all shadow-sm active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
            </svg>
            <span className="whitespace-nowrap">Continue with WhatsApp OTP</span>
          </button>
          <p className="text-center text-[11px] text-[#959088] leading-snug">
            You&apos;ll receive your 6-digit login OTP directly on WhatsApp
          </p>

          {/* Explicit Affirmative 18+ & Legal Consent Checkbox (DPDP & IT Rules) */}
          <label
            className={`flex items-start gap-2.5 pt-2 px-3 py-2.5 rounded-xl cursor-pointer select-none transition ${
              authErrorType === "CONSENT"
                ? "bg-amber-500/10 border border-amber-400/60"
                : ""
            }`}
          >
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => {
                setConsentAccepted(e.target.checked);
                if (e.target.checked && authErrorType === "CONSENT") {
                  setAuthError(null);
                  setAuthErrorType(null);
                  setPendingConsentAction(null);
                }
              }}
              className="mt-0.5 rounded border-[#35322d] bg-[#1A1816] text-[#FFC629] focus:ring-[#FFC629] shrink-0"
            />
            <span className="text-[11px] text-[#A8A39B] leading-relaxed">
              I confirm I am <strong className="text-[#F5F4F2]">18+</strong> and agree to TMD&apos;s{" "}
              <Link href="/terms" className="underline text-[#E5E2DC] hover:text-[#FFC629] transition">
                Terms
              </Link>
              ,{" "}
              <Link href="/privacy" className="underline text-[#E5E2DC] hover:text-[#FFC629] transition">
                Privacy Policy
              </Link>
              ,{" "}
              <Link href="/child-safety" className="underline text-[#E5E2DC] hover:text-[#FFC629] transition">
                Child Safety
              </Link>{" "}
              &amp;{" "}
              <Link href="/community-guidelines" className="underline text-[#E5E2DC] hover:text-[#FFC629] transition">
                Guidelines
              </Link>
              .
            </span>
          </label>

          {/* Instant Demo Fallback */}
          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={handleInstantDemoLogin}
              disabled={isDemoLoading}
              className="text-xs font-semibold text-[#FFC629] hover:text-[#FFE382] hover:underline underline-offset-4 transition cursor-pointer disabled:opacity-50"
            >
              {isDemoLoading ? "Signing in to Demo Account..." : "WhatsApp OTP unavailable? Tap here for Instant Demo Login"}
            </button>
          </div>

          {/* Public Footer Compliance Links */}
          <div className="text-center pt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[#959088]">
            <Link href="/safety" className="hover:text-[#FFC629] transition">Safety Tips</Link>
            <span>•</span>
            <Link href="/refund" className="hover:text-[#FFC629] transition">Refund Policy</Link>
            <span>•</span>
            <Link href="/cookies" className="hover:text-[#FFC629] transition">Cookies</Link>
            <span>•</span>
            <Link href="/delete-account" className="hover:text-[#FFC629] transition">Delete Account</Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-[#FFC629] transition">Grievance &amp; Contact</Link>
          </div>
        </div>
      </div>

      {/* Interactive Verification Modal */}
      {authMode && (
        <AuthModal
          initialProvider={authMode === "EMAIL" ? "EMAIL_OTP" : "PHONE_OTP"}
          onSuccess={onSuccess}
          onCancel={() => setAuthMode(null)}
        />
      )}
    </div>
  );
};
