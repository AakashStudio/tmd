"use client";

import React, { useEffect, useState } from "react";

interface SplashScreenProps {
  onFinish?: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationMs = 2000,
}) => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, Math.max(500, durationMs - 400));

    const endTimer = setTimeout(() => {
      onFinish?.();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between items-center bg-[#121110] text-[#F5F4F2] px-6 py-12 transition-opacity duration-400 ease-out select-none ${
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="w-full flex justify-between items-center text-xs text-[#959088] pt-2 opacity-0">
        <span>TMD</span>
      </div>

      {/* Center Floating Redwood Gold Emblem */}
      <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
        <div className="relative flex items-center justify-center">
          {/* Subtle Warm Redwood Glow */}
          <div className="absolute w-36 h-36 rounded-full bg-[#FFC629]/10 blur-2xl pointer-events-none" />

          {/* Redwood Gold Icon Badge */}
          <div className="relative z-10 w-24 h-24 rounded-2xl bg-[#FFC629] flex items-center justify-center shadow-lg border border-amber-300/40">
            <svg
              className="w-11 h-11 text-[#121110] fill-current"
              viewBox="0 0 24 24"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        </div>

        {/* Brand Text */}
        <div className="mt-5 flex flex-col items-center text-center">
          <span className="text-2xl font-bold tracking-wide text-[#F5F4F2]">
            TMD
          </span>
          <span className="text-[10px] font-semibold tracking-[0.22em] text-[#FFC629] uppercase mt-1">
            The Match Date
          </span>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="flex flex-col items-center gap-1.5 pb-4">
        <span className="text-xs tracking-normal text-[#C9C6C1] font-medium">
          Made with <span className="text-[#FFC629] inline-block">💛</span> for Singles
        </span>
        <span className="text-[10px] font-semibold tracking-widest text-[#959088] uppercase flex items-center gap-1.5">
          TMD <span className="text-[#6a655e]">•</span> REAL DATES. REAL CHEMISTRY.
        </span>
      </div>
    </div>
  );
};
