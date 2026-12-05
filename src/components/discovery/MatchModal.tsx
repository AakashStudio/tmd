"use client";

import { useRouter } from "next/navigation";
import { MatchCelebration } from "@/hooks/useDiscovery";

interface MatchModalProps {
  match: MatchCelebration;
  currentUserPhotoUrl?: string | null;
  onClose: () => void;
}

export function MatchModal({
  match,
  currentUserPhotoUrl,
  onClose,
}: MatchModalProps) {
  const router = useRouter();

  const handleSendMessage = () => {
    onClose();
    router.push(`/chat?conversationId=${match.conversationId}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-sm rounded-xl bg-[#191816] border border-[#2e2c28] p-6 text-center shadow-2xl space-y-5 relative overflow-hidden">
        {/* Header */}
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-widest font-semibold text-[#FFC629]">
            Congratulations
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-[#F5F4F2]">
            It&apos;s a Match!
          </h2>
          <p className="text-xs text-[#959088]">
            You and <span className="text-[#F5F4F2] font-semibold">{match.matchedUser.name}</span> liked each other
          </p>
        </div>

        {/* Avatars */}
        <div className="relative flex items-center justify-center py-2">
          {/* User Photo */}
          <div className="w-20 h-20 rounded-full border-2 border-[#FFC629] overflow-hidden shadow-md -mr-3 z-10 bg-[#22201d]">
            <img
              src={currentUserPhotoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300"}
              alt="You"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src =
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300";
              }}
            />
          </div>

          {/* Heart Badge */}
          <div className="z-20 w-9 h-9 rounded-full bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white shadow-lg border-2 border-zinc-950 text-xs font-bold">
            ❤️
          </div>

          {/* Matched User Photo */}
          <div className="w-20 h-20 rounded-full border-4 border-pink-500/80 overflow-hidden shadow-xl -ml-3 z-10 bg-zinc-800">
            <img
              src={match.matchedUser.photoUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300"}
              alt={match.matchedUser.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src =
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300";
              }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleSendMessage}
            className="w-full py-3 px-4 rounded-lg font-bold text-[#121110] bg-[#FFC629] hover:bg-[#F3B916] active:scale-[0.99] transition shadow-sm text-xs"
          >
            Send Message 💬
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-lg font-semibold text-[#C9C6C1] hover:text-[#F5F4F2] bg-[#22201d] hover:bg-[#2b2824] border border-[#322f2b] transition text-xs"
          >
            Keep Swiping
          </button>
        </div>
      </div>
    </div>
  );
}
