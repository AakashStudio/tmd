"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ChevronLeft, ChevronDown, Sparkles } from "lucide-react";

interface AuthModalProps {
  onSuccess: (hasProfile: boolean) => void;
  onCancel?: () => void;
  initialProvider?: "PHONE_OTP" | "EMAIL_OTP";
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { sendOtp, verifyOtp } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [step, setStep] = useState<"REQUEST_OTP" | "VERIFY_OTP">("REQUEST_OTP");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState<number>(0);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  // Prevent background scrollbar from causing horizontal scrollbar on Windows
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Focus phone input on mount
  useEffect(() => {
    if (step === "REQUEST_OTP") {
      phoneInputRef.current?.focus();
    } else {
      otpInputRefs.current[0]?.focus();
    }
  }, [step]);

  // Resend countdown timer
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
  const isPhoneValid = cleanDigits.length === 10;
  const otpString = otp.join("");
  const isOtpValid = otpString.length === 6;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhoneNumber(raw);
    if (error) setError(null);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isPhoneValid) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const res = await sendOtp("PHONE_OTP", cleanDigits);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
      }
      setStep("VERIFY_OTP");
      setResendTimer(30);
      setOtp(["", "", "", "", "", ""]);
    } catch (err: any) {
      setError(err.message || "Failed to send verification code");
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

    // Auto-advance to next input
    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }

    // Auto-verify if all 6 digits entered
    const fullCode = newOtp.join("");
    if (fullCode.length === 6) {
      executeVerify(fullCode);
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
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
      const nextIndex = Math.min(pasted.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
    }
  };

  const executeVerify = async (code: string) => {
    if (code.length !== 6 || isLoading) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await verifyOtp("PHONE_OTP", cleanDigits, code);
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

  const autoFillDevOtp = (code: string) => {
    const digits = code.split("").slice(0, 6);
    setOtp(digits);
    executeVerify(code);
  };

  const formatDisplayPhone = (digits: string) => {
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 overflow-x-hidden overflow-y-auto box-border">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] flex flex-col justify-between rounded-2xl border border-[#2e2c28] shadow-2xl p-5 sm:p-6 overflow-hidden relative box-border animate-in fade-in duration-200">
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between pb-3">
          <button
            type="button"
            onClick={step === "VERIFY_OTP" ? () => { setStep("REQUEST_OTP"); setError(null); } : onCancel}
            className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/60 flex items-center justify-center text-[#FFC629] transition active:scale-95"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4 text-[#FFC629]" />
          </button>

          {/* TMD Brand Chip */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#22201d] border border-[#322f2b] text-[11px] font-semibold text-[#C9C6C1]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFC629]" />
            <span>TMD SECURE</span>
          </div>
        </div>

        {/* Main Form Content Area */}
        <div className="py-4">
          {step === "REQUEST_OTP" ? (
            /* ================= STEP 1: PHONE NUMBER INPUT ================= */
            <div className="space-y-5">
              {/* Redwood Heading */}
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-[26px] font-bold text-[#F5F4F2] tracking-tight leading-tight">
                  What&apos;s your number?
                </h1>
                <p className="text-xs text-[#959088] font-normal leading-relaxed">
                  We&apos;ll send a 6-digit code to verify your account &amp; keep TMD safe for real dates.
                </p>
              </div>

              {/* Redwood Underlined Phone Input with IN Country Chip */}
              <div className="pt-2">
                <div className="flex items-center gap-3 pb-2.5 border-b border-[#3a3731] focus-within:border-[#FFC629] transition-colors">
                  {/* Country Code Chip */}
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#22201d] border border-[#322f2b] text-xs font-semibold text-[#F5F4F2] select-none shrink-0">
                    <span>🇮🇳 IN</span>
                    <span className="text-[#F5F4F2] font-bold">+91</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#959088]" />
                  </div>

                  {/* Number Input */}
                  <input
                    ref={phoneInputRef}
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="00000 00000"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    disabled={isLoading}
                    className="flex-1 min-w-0 bg-transparent text-xl sm:text-2xl font-black tracking-wider text-white placeholder-zinc-700 focus:outline-none"
                  />
                </div>

                <div className="mt-2.5">
                  <span className="text-[11px] text-zinc-500">Enter 10-digit mobile number</span>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium">
                  {error}
                </div>
              )}

              {/* TMD Legal Disclaimer */}
              <div className="pt-1 text-xs text-zinc-400 leading-relaxed space-y-2">
                <p>
                  By entering your number and tapping &ldquo;Next&rdquo;, you agree to receive verification codes and secure login alerts from TMD. Consent is not required to browse.
                </p>
                <p className="text-[11px] text-zinc-500">
                  Opt out at any time in account settings. We never share your phone number with matches or third parties.
                </p>
              </div>
            </div>
          ) : (
            /* ================= STEP 2: 6-DIGIT OTP INPUT ================= */
            <div className="space-y-5">
              {/* Heading */}
              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-[26px] font-bold text-[#F5F4F2] tracking-tight leading-tight">
                  Enter your code
                </h1>
                <div className="flex items-center gap-2 text-xs text-[#959088] font-normal">
                  <span>
                    Sent to <strong className="text-[#F5F4F2] font-semibold">+91 {formatDisplayPhone(cleanDigits)}</strong>
                  </span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("REQUEST_OTP");
                      setOtp(["", "", "", "", "", ""]);
                      setError(null);
                    }}
                    className="text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-2 transition"
                  >
                    Edit number
                  </button>
                </div>
              </div>

              {/* 6 Individual Digit Boxes (Redwood 8px) */}
              <div className="pt-2">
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



              {/* Error Message */}
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium">
                  {error}
                </div>
              )}

              {/* Resend Countdown */}
              <div className="text-center pt-2">
                {resendTimer > 0 ? (
                  <p className="text-xs text-zinc-500 font-medium">
                    Resend code in <strong className="text-zinc-300 font-bold">{resendTimer}s</strong>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    disabled={isLoading}
                    className="text-xs text-amber-400 hover:text-amber-300 font-bold underline underline-offset-4 transition"
                  >
                    Didn&apos;t get a code? Resend
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Button */}
        <div className="pt-4 pb-1">
          {step === "REQUEST_OTP" ? (
            <button
              type="button"
              onClick={() => handleSendOtp()}
              disabled={!isPhoneValid || isLoading}
              className={`w-full py-3.5 px-6 rounded-lg font-bold text-sm tracking-normal transition-all shadow-sm active:scale-[0.99] ${
                isPhoneValid && !isLoading
                  ? "bg-[#FFC629] text-[#121110] hover:bg-[#F3B916] cursor-pointer"
                  : "bg-[#22201d] text-[#7a756d] cursor-not-allowed"
              }`}
            >
              {isLoading ? "Sending code..." : "Next"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={!isOtpValid || isLoading}
              className={`w-full py-3.5 px-6 rounded-lg font-bold text-sm tracking-normal transition-all shadow-sm active:scale-[0.99] ${
                isOtpValid && !isLoading
                  ? "bg-[#FFC629] text-[#121110] hover:bg-[#F3B916] cursor-pointer"
                  : "bg-[#22201d] text-[#7a756d] cursor-not-allowed"
              }`}
            >
              {isLoading ? "Verifying..." : "Verify & Continue"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
