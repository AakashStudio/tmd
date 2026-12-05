"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthModal } from "./AuthModal";
import { AlertCircle, X, ShieldAlert, ArrowRight } from "lucide-react";

interface MeetupAuthHeroProps {
  onSuccess: (hasProfile: boolean) => void;
}

export const MeetupAuthHero: React.FC<MeetupAuthHeroProps> = ({ onSuccess }) => {
  const [authMode, setAuthMode] = useState<"PHONE" | "EMAIL" | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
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
            "Google Login credentials (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) need to be configured on the server. Please sign in instantly with Phone Number."
          );
        } else if (errorParam === "access_denied") {
          setAuthError("Google Sign-In was cancelled. Please try again or use Phone Number.");
        } else {
          setAuthError(`Sign-in error (${errorParam}). Please try again or use Phone Number.`);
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
      setAuthError("Please confirm you are 18+ and agree to our Terms & Privacy Policy before continuing with Phone.");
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

  return (
    <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-xl relative box-border overflow-hidden flex flex-col justify-between select-none">
      {/* Top Background Artwork Header */}
      <div className="relative w-full h-[380px] sm:h-[400px] flex flex-col items-center justify-between pt-6 pb-4 overflow-hidden">
        {/* Cinematic TMD Date Hero Artwork */}
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url('/images/tmd-auth-hero.jpg')`,
            backgroundPosition: "center 25%",
            backgroundSize: "cover",
          }}
        />

        {/* Smooth dark gradients for seamless blend into dark UI */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 via-black/30 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#191816] via-[#191816]/90 to-transparent pointer-events-none" />

        {/* Top App Branding: Official TMD Logo */}
        <div className="relative z-10 flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#191816]/85 backdrop-blur-md border border-[#35322d] shadow-md">
          <div className="w-8 h-8 rounded-lg bg-[#FFC629] flex items-center justify-center shadow-sm">
            <svg
              className="w-4 h-4 text-black fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <div className="flex flex-col text-left">
            <span className="text-base font-bold tracking-wide text-[#F5F4F2] leading-tight">
              TMD
            </span>
            <span className="text-[9px] font-semibold tracking-[0.18em] text-[#FFC629] uppercase leading-none">
              The Match Date
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Content & Action Section */}
      <div className="relative z-10 px-5 pb-8 pt-2 flex flex-col justify-end space-y-4">
        {/* Auth Error Notification Banner */}
        {authError && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Notice</span>
              </div>
              <button
                type="button"
                onClick={dismissError}
                className="text-zinc-400 hover:text-white p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="leading-relaxed text-zinc-300 text-[11px]">{authError}</p>
            {authErrorType === "CONSENT" ? (
              <button
                type="button"
                onClick={handleConfirmConsentAndContinue}
                className="self-start inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 underline underline-offset-4"
              >
                {pendingConsentAction === "PHONE"
                  ? "I confirm 18+ & Continue with Phone"
                  : "I confirm 18+ & Continue with Google"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  dismissError();
                  if (consentAccepted) {
                    setAuthMode("PHONE");
                  } else {
                    setAuthErrorType("CONSENT");
                    setPendingConsentAction("PHONE");
                    setAuthError("Please confirm you are 18+ and agree to our Terms & Privacy Policy before continuing with Phone.");
                  }
                }}
                className="self-start inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 underline underline-offset-4"
              >
                Continue with Phone Number
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Hero Slogan */}
        <div className="text-center mb-1 space-y-1">
          <h1 className="text-[24px] font-bold text-[#F5F4F2] tracking-[-0.02em] leading-tight">
            Real Dates. Real Chemistry.
          </h1>
          <p className="text-xs text-[#A8A39B] font-normal">
            Discover verified singles & real-world dating events
          </p>
        </div>

        {/* Social & Primary Action Buttons (Uniform width across entire app) */}
        <div className="space-y-2.5 w-full">
          {/* Google Button */}
          <button
            type="button"
            disabled={isGoogleLoading}
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-lg bg-[#252320] hover:bg-[#2f2c28] border border-[#3a3630] text-[#F5F4F2] text-[13px] font-semibold transition-all shadow-sm active:scale-[0.98] disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
            ) : (
              /* Google G icon */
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

          {/* Phone Number Button */}
          <button
            type="button"
            onClick={handlePhoneSignInClick}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-lg bg-[#FFC629] hover:bg-[#F3B916] text-[#121110] text-sm font-bold tracking-normal transition-all shadow-sm active:scale-[0.99] whitespace-nowrap"
          >
            {/* Phone Icon */}
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
            </svg>
            <span className="whitespace-nowrap">Continue with Phone Number</span>
          </button>

          {/* Explicit Affirmative 18+ & Legal Consent Checkbox (DPDP & IT Rules) */}
          <label
            className={`flex items-start gap-2.5 pt-2 px-2 py-2 rounded-xl cursor-pointer select-none transition ${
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
              className="mt-0.5 rounded border-zinc-700 bg-zinc-900 text-[#FFC629] focus:ring-amber-400 shrink-0"
            />
            <span className="text-[11px] text-zinc-400 leading-relaxed">
              I confirm I am <strong>18+</strong> and agree to TMD&apos;s{" "}
              <Link href="/terms" className="underline text-zinc-200 hover:text-amber-300 transition">
                Terms
              </Link>
              ,{" "}
              <Link href="/privacy" className="underline text-zinc-200 hover:text-amber-300 transition">
                Privacy Policy
              </Link>
              ,{" "}
              <Link href="/child-safety" className="underline text-zinc-200 hover:text-amber-300 transition">
                Child Safety
              </Link>{" "}
              &amp;{" "}
              <Link href="/community-guidelines" className="underline text-zinc-200 hover:text-amber-300 transition">
                Guidelines
              </Link>
              .
            </span>
          </label>

          {/* Public Footer Compliance Links */}
          <div className="text-center pt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-zinc-500">
            <Link href="/safety" className="hover:text-amber-300 transition">Safety Tips</Link>
            <span>•</span>
            <Link href="/refund" className="hover:text-amber-300 transition">Refund Policy</Link>
            <span>•</span>
            <Link href="/cookies" className="hover:text-amber-300 transition">Cookies</Link>
            <span>•</span>
            <Link href="/delete-account" className="hover:text-amber-300 transition">Delete Account</Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-amber-300 transition">Grievance &amp; Contact</Link>
          </div>
        </div>
      </div>

      {/* Interactive Full Screen Verification */}
      {authMode && (
        <AuthModal
          initialProvider="PHONE_OTP"
          onSuccess={onSuccess}
          onCancel={() => setAuthMode(null)}
        />
      )}
    </div>
  );
};
