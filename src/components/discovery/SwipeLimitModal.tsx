"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SwipeLimitInfo } from "@/hooks/useDiscovery";

interface SwipeLimitModalProps {
  info: SwipeLimitInfo;
  onClose: () => void;
}

export function SwipeLimitModal({ info, onClose }: SwipeLimitModalProps) {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(info.secondsUntilReset);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-xl bg-[#191816] border border-[#2e2c28] p-6 text-center shadow-2xl space-y-5 relative">
        <div className="w-14 h-14 mx-auto rounded-xl bg-[#FFC629]/15 border border-[#FFC629]/30 flex items-center justify-center text-2xl">
          ⏳
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#F5F4F2]">Out of Swipes!</h2>
          <p className="text-xs text-[#959088]">
            Free accounts receive 25 free likes every 12-hour window. Your likes will reset in:
          </p>
        </div>

        {/* Countdown Box */}
        <div className="py-3 px-4 rounded-lg bg-[#141311] border border-[#322f2b] text-[#FFC629] font-mono text-2xl font-bold tracking-wider">
          {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
          {String(seconds).padStart(2, "0")}
        </div>

        {/* Upgrade Call to action */}
        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push("/plan");
            }}
            className="w-full py-3 px-4 rounded-lg font-bold text-[#121110] bg-[#FFC629] hover:bg-[#F3B916] transition shadow-sm text-sm"
          >
            Get Unlimited Swipes (from ₹29) →
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-lg font-semibold text-[#959088] hover:text-[#F5F4F2] hover:bg-[#22201d] transition text-xs"
          >
            I&apos;ll wait for the reset
          </button>
        </div>
      </div>
    </div>
  );
}
