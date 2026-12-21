"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ChevronLeft, ChevronDown, Mail, Phone, Sparkles } from "lucide-react";

interface AuthModalProps {
  onSuccess: (hasProfile: boolean) => void;
  onCancel?: () => void;
  initialProvider?: "PHONE_OTP" | "EMAIL_OTP";
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onSuccess,
  onCancel,
  initialProvider = "PHONE_OTP",
}) => {
  const { sendOtp, verifyOtp } = useAuth();
  const [provider, setProvider] = useState<"PHONE_OTP" | "EMAIL_OTP">(initialProvider);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [step, setStep] = useState<"REQUEST_OTP" | "VERIFY_OTP">("REQUEST_OTP");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState<number>(0);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  useEffect(() => {
    if (step === "REQUEST_OTP") {
      if (provider === "PHONE_OTP") phoneInputRef.current?.focus();
      else emailInputRef.current?.focus();
    } else {
      otpInputRefs.current[0]?.focus();
    }
  }, [step, provider]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const cleanDigits = phoneNumber.replace(/\D/g, "");
  const cleanEmail = emailAddress.trim().toLowerCase();
  const isPhoneValid = cleanDigits.length === 10;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);
  const isIdentifierValid = provider === "PHONE_OTP" ? isPhoneValid : isEmailValid;
  const activeIdentifier = provider === "PHONE_OTP" ? cleanDigits : cleanEmail;

  const otpString = otp.join("");
  const isOtpValid = otpString.length === 6;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhoneNumber(raw);
    if (error) setError(null);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isIdentifierValid) {
      setError(
        provider === "PHONE_OTP"
          ? "Please enter a valid 10-digit WhatsApp mobile number"
          : "Please enter a valid email address"
      );
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const res = await sendOtp(provider, activeIdentifier);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
        setOtp(String(res.devOtp).split("").slice(0, 6));
      } else {
        setDevOtpHint(null);
        setOtp(["", "", "", "", "", ""]);
      }
      setStep("VERIFY_OTP");
      setResendTimer(30);
    } catch (err: any) {
      setError(err.message || "Failed to send verification code");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInstantDemoSignIn = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await verifyOtp("PHONE_OTP", "9876543210", "123456");
      onSuccess(Boolean(res?.hasProfile));
    } catch (err: any) {
      setError(err?.message || "Failed to sign in with Demo Account.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (val: string, index: number) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (error) setError(null);

    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }

    const fullCode = newOtp.join("");
    if (fullCode.length === 6) {
      executeVerify(fullCode);
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const newOtp = [...otp];
    for (let i = 0; i < 6; i++) {
      newOtp[i] = pasted[i] || "";
    }
    setOtp(newOtp);

    if (pasted.length === 6) {
      executeVerify(pasted);
    } else {
      otpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const executeVerify = async (code: string) => {
    if (code.length !== 6 || isLoading) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await verifyOtp(provider, activeIdentifier, code);
      onSuccess(res.hasProfile);
    } catch (err: any) {
      setError(err.message || "Invalid verification code. Please check and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOtpValid) {
      setError("Please enter the complete 6-digit code");
      return;
    }
    executeVerify(otpString);
  };

  const formatDisplayPhone = (digits: string) => {
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center py-4 sm:py-8 px-3 sm:px-4 overflow-x-hidden overflow-y-auto box-border">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] flex flex-col justify-between rounded-2xl border border-[#2e2c28] shadow-2xl p-6 overflow-hidden relative box-border animate-in fade-in duration-200">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between pb-4">
          <button
            type="button"
            onClick={step === "VERIFY_OTP" ? () => { setStep("REQUEST_OTP"); setError(null); } : onCancel}
            className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/60 flex items-center justify-center text-[#FFC629] transition active:scale-95 cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4 text-[#FFC629]" />
          </button>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#22201d] border border-[#322f2b] text-[11px] font-semibold text-[#C9C6C1]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFC629]" />
            <span>TMD SECURE</span>
          </div>
        </div>

        {/* Main Form Content Area */}
        <div className="py-2">
          {step === "REQUEST_OTP" ? (
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <h1 className="text-2xl font-bold text-[#F5F4F2] tracking-tight leading-tight">
                  {provider === "PHONE_OTP" ? "Sign in with WhatsApp OTP" : "Sign in with Email OTP"}
                </h1>
                <p className="text-xs text-[#959088] font-normal leading-relaxed">
                  {provider === "PHONE_OTP"
                    ? "You\u2019ll get a 6-digit OTP directly on WhatsApp to keep TMD safe for real dates."
                    : "We\u2019ll send a 6-digit verification code to your email to keep TMD safe for real dates."}
                </p>
              </div>

              {/* Phone / Email Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#121110] border border-[#2e2c28]">
                <button
                  type="button"
                  onClick={() => { setProvider("PHONE_OTP"); setError(null); }}
                  className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    provider === "PHONE_OTP"
                      ? "bg-[#FFC629] text-[#121110] shadow-sm"
                      : "text-[#A8A39B] hover:text-[#F5F4F2]"
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setProvider("EMAIL_OTP"); setError(null); }}
                  className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    provider === "EMAIL_OTP"
                      ? "bg-[#FFC629] text-[#121110] shadow-sm"
                      : "text-[#A8A39B] hover:text-[#F5F4F2]"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>
              </div>

              {provider === "PHONE_OTP" ? (
                <div className="pt-1">
                  <div className="flex items-center gap-3 pb-2.5 border-b border-[#3a3731] focus-within:border-[#FFC629] transition-colors">
                    <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#22201d] border border-[#322f2b] text-xs font-semibold text-[#F5F4F2] select-none shrink-0">
                      <span>🇮🇳 IN</span>
                      <span className="text-[#F5F4F2] font-bold">+91</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#959088]" />
                    </div>

                    <input
                      ref={phoneInputRef}
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="9876543210"
                      value={phoneNumber}
                      onChange={handlePhoneChange}
                      disabled={isLoading}
                      className="flex-1 min-w-0 bg-transparent text-xl font-black tracking-wider text-white placeholder-[#4a453e] focus:outline-none"
                    />
                  </div>
                  <div className="mt-2">
                    <span className="text-[11px] text-[#959088]">Enter your 10-digit WhatsApp number — OTP will be sent directly on WhatsApp</span>
                  </div>
                </div>
              ) : (
                <div className="pt-1 space-y-1.5">
                  <input
                    ref={emailInputRef}
                    type="email"
                    placeholder="you@example.com"
                    value={emailAddress}
                    onChange={(e) => { setEmailAddress(e.target.value); if (error) setError(null); }}
                    disabled={isLoading}
                    className="w-full px-4 py-3.5 rounded-xl bg-[#141311] border border-[#35322d] text-sm font-medium text-[#F5F4F2] placeholder-[#6e6a63] focus:outline-none focus:border-[#FFC629]"
                  />
                  <span className="text-[11px] text-[#959088] block">Enter your email address for a 6-digit login code</span>
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300 space-y-2.5">
                  <p className="font-medium leading-relaxed">{error}</p>
                  <button
                    type="button"
                    onClick={handleInstantDemoSignIn}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFC629] text-[#121110] font-extrabold text-xs hover:bg-[#ffcf47] transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Enter Instant Demo Account</span>
                  </button>
                </div>
              )}

              <div className="text-[11px] text-[#959088] leading-relaxed">
                {provider === "PHONE_OTP"
                  ? "By tapping Send WhatsApp OTP, you agree to receive your 6-digit OTP on WhatsApp from TMD. We never share your contact details with matches."
                  : "By tapping Send Email OTP, you agree to receive verification codes from TMD. We never share your contact details with matches."}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[#F5F4F2] tracking-tight leading-tight">
                  {provider === "PHONE_OTP" ? "Check your WhatsApp" : "Enter your code"}
                </h1>
                <div className="flex items-center gap-2 text-xs text-[#959088] font-normal flex-wrap">
                  <span>
                    {provider === "PHONE_OTP" ? "OTP sent on WhatsApp to " : "Sent to "}
                    <strong className="text-[#F5F4F2] font-semibold">
                      {provider === "PHONE_OTP" ? `+91 ${formatDisplayPhone(cleanDigits)}` : cleanEmail}
                    </strong>
                  </span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("REQUEST_OTP");
                      setOtp(["", "", "", "", "", ""]);
                      setError(null);
                    }}
                    className="text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-2 transition cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {devOtpHint && (
                <div className="p-3 rounded-xl bg-[#24211E] border border-[#FFC629]/45 text-xs text-[#FFC629] font-semibold">
                  Test/Dev OTP auto-filled: {devOtpHint}
                </div>
              )}

              <div className="pt-1">
                <div className="grid grid-cols-6 gap-2 w-full">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpInputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otp[index] || ""}
                      onChange={(e) => handleOtpChange(e.target.value, index)}
                      onKeyDown={(e) => handleOtpKeyDown(e, index)}
                      onPaste={handleOtpPaste}
                      disabled={isLoading}
                      className={`w-full h-12 sm:h-14 text-center text-xl sm:text-2xl font-bold rounded-lg border transition-all ${
                        otp[index]
                          ? "border-[#FFC629] bg-[#FFC629]/10 text-[#F5F4F2]"
                          : "border-[#322f2b] bg-[#141311] text-[#F5F4F2] focus:border-[#FFC629] focus:bg-[#191816]"
                      } outline-none`}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium">
                  {error}
                </div>
              )}

              <div className="text-center pt-1">
                {resendTimer > 0 ? (
                  <p className="text-xs text-[#959088] font-medium">
                    Resend code in <strong className="text-[#C9C6C1] font-bold">{resendTimer}s</strong>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    disabled={isLoading}
                    className="text-xs text-amber-400 hover:text-amber-300 font-bold underline underline-offset-4 transition cursor-pointer"
                  >
                    {provider === "PHONE_OTP" ? "Didn\u2019t get OTP on WhatsApp? Resend" : "Didn\u2019t get a code? Resend"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Button */}
        <div className="pt-5 pb-1 space-y-2.5">
          {step === "REQUEST_OTP" ? (
            <>
              <button
                type="button"
                onClick={() => handleSendOtp()}
                disabled={!isIdentifierValid || isLoading}
                className={`w-full py-3.5 px-6 rounded-full font-extrabold text-sm tracking-normal transition-all shadow-sm active:scale-[0.99] ${
                  isIdentifierValid && !isLoading
                    ? "bg-[#FFC629] text-[#121110] hover:bg-[#ffcf47] cursor-pointer"
                    : "bg-[#22201d] text-[#7a756d] cursor-not-allowed"
                }`}
              >
                {isLoading
                  ? provider === "PHONE_OTP"
                    ? "Sending WhatsApp OTP..."
                    : "Sending code..."
                  : provider === "PHONE_OTP"
                  ? "Send WhatsApp OTP"
                  : "Send Email OTP"}
              </button>
              <button
                type="button"
                onClick={handleInstantDemoSignIn}
                disabled={isLoading}
                className="w-full py-2 text-center text-[11px] font-semibold text-[#FFC629] hover:underline cursor-pointer"
              >
                Skip OTP • Enter Instant Demo Account
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={!isOtpValid || isLoading}
              className={`w-full py-3.5 px-6 rounded-full font-extrabold text-sm tracking-normal transition-all shadow-sm active:scale-[0.99] ${
                isOtpValid && !isLoading
                  ? "bg-[#FFC629] text-[#121110] hover:bg-[#ffcf47] cursor-pointer"
                  : "bg-[#22201d] text-[#7a756d] cursor-not-allowed"
              }`}
            >
              {isLoading ? "Verifying..." : "Verify & Enter TMD"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
