"use client";

import React, { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useChat } from "@/hooks/useChat";
import { ViewOnceViewerModal } from "@/components/chat/ViewOnceViewerModal";
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  ArrowLeft,
  Send,
  Camera,
  MoreVertical,
  ShieldCheck,
  Check,
  CheckCheck,
  Eye,
  Lock,
} from "lucide-react";
import Link from "next/link";

export default function ConversationPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params?.id as string;

  const handleBack = () => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const fromTab = urlParams.get("from") || sessionStorage.getItem("tmd_chat_tab") || "CHAT";
      router.push(`/chat?tab=${encodeURIComponent(fromTab)}`);
    } else {
      router.push("/chat?tab=CHAT");
    }
  };

  const {
    messages,
    partner,
    isLoading,
    isSending,
    sendMessage,
    sendViewOncePhoto,
    openViewOnce,
  } = useChat(conversationId);

  const [inputText, setInputText] = useState("");
  const [activeStreamUrl, setActiveStreamUrl] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text) return;
    sendMessage(text);
    setInputText("");
    // Keep cursor active in input box without losing focus (mobile + web)
    textInputRef.current?.focus();
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 20);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        sendViewOncePhoto(base64);
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenMedia = async (mediaId: string) => {
    const streamUrl = await openViewOnce(mediaId);
    if (streamUrl) {
      setActiveStreamUrl(streamUrl);
    }
  };

  const handleBlockPartner = async () => {
    if (!partner) return;
    if (!confirm(`Are you sure you want to block ${partner.name}? Communication will be severed immediately.`)) {
      return;
    }
    setShowMenu(false);
    try {
      await fetch("/api/safety/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockedUserId: partner.userId }),
      });
      alert(`${partner.name} has been blocked.`);
      router.push("/chat");
    } catch {
      router.push("/chat");
    }
  };

  const handleReportPartner = async () => {
    if (!partner) return;
    const reason = prompt(`Why are you reporting ${partner.name}? (e.g. Inappropriate messages, harassment, scam)`);
    if (reason === null) return;
    setShowMenu(false);
    try {
      await fetch("/api/safety/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedUserId: partner.userId,
          reason: "INAPPROPRIATE_BEHAVIOR",
          details: reason.trim() || "Reported from active chat",
          autoBlock: true,
        }),
      });
      alert(`Report submitted for ${partner.name}. They have been blocked.`);
      router.push("/chat");
    } catch {
      router.push("/chat");
    }
  };

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-0 sm:py-8 px-0 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md h-[100dvh] sm:h-[92vh] sm:max-h-[844px] min-h-[500px] bg-[#191816] text-[#F5F4F2] rounded-none sm:rounded-2xl border-0 sm:border border-[#2e2c28] shadow-xl relative box-border overflow-hidden flex flex-col justify-between">
        {/* Top Header */}
      <header className="px-3.5 py-3 border-b border-[#2e2c28] flex items-center justify-between sticky top-0 bg-[#191816]/95 backdrop-blur-md z-30">
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleBack}
            className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/50 flex items-center justify-center text-[#FFC629] transition active:scale-95 shadow-sm"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4 text-[#FFC629]" />
          </button>

          {partner && (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-[#35322d] bg-[#22201d] shrink-0">
                <UserAvatar src={partner.photoUrl} alt={partner.name} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-bold text-sm text-[#F5F4F2] truncate max-w-[140px]">
                    {partner.name}
                  </h2>
                  {partner.isVerified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  )}
                </div>
                <span className="text-[10px] text-emerald-400">Active</span>
              </div>
            </div>
          )}
        </div>

        {/* Safety Options Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu((prev) => !prev)}
            className="p-2 rounded-lg hover:bg-[#252320] text-[#A8A39B] hover:text-[#F5F4F2] transition"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-10 w-44 rounded-lg bg-[#22201d] border border-[#35322d] shadow-xl py-1 z-40 text-xs animate-in fade-in">
              <button
                type="button"
                onClick={handleReportPartner}
                className="w-full text-left px-4 py-2 hover:bg-[#2a2723] text-rose-400 font-medium"
              >
                Report User
              </button>
              <button
                type="button"
                onClick={handleBlockPartner}
                className="w-full text-left px-4 py-2 hover:bg-[#2a2723] text-rose-500 font-medium"
              >
                Block User
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Message Thread */}
      <main className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16 text-[#959088] text-xs space-y-1">
            <p>No messages yet.</p>
            <p className="text-[#A8A39B] font-medium">Say hi and spark a date!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isText = m.type === "TEXT";
            const isViewOnce = m.type === "VIEW_ONCE_PHOTO";

            return (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.isFromMe ? "items-end" : "items-start"
                }`}
              >
                {/* Bubble Container */}
                <div
                  className={`max-w-[78%] rounded-xl p-3 text-sm shadow-sm ${
                    m.isFromMe
                      ? "bg-[#FFC629] text-[#121110] font-medium rounded-br-sm"
                      : "bg-[#22201d] border border-[#35322d] text-[#F5F4F2] rounded-bl-sm"
                  }`}
                >
                  {isText && (
                    <p className="leading-relaxed break-words whitespace-pre-wrap">
                      {m.content}
                    </p>
                  )}

                  {isViewOnce && (
                    <div className="space-y-1.5">
                      {m.media?.isOpened ? (
                        <div className="flex items-center gap-2 text-xs text-[#A8A39B] py-1">
                          <Eye className="w-4 h-4 opacity-50" />
                          <span className="italic">Photo opened</span>
                        </div>
                      ) : m.media?.isExpired ? (
                        <div className="flex items-center gap-2 text-xs text-[#959088] py-1">
                          <Lock className="w-4 h-4 opacity-50" />
                          <span className="italic">Photo expired</span>
                        </div>
                      ) : m.media?.canOpen ? (
                        /* Clickable View Once Bubble for Recipient */
                        <button
                          type="button"
                          onClick={() => handleOpenMedia(m.media!.id)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#FFC629]/15 border border-[#FFC629]/35 text-[#FFC629] hover:bg-[#FFC629]/25 transition text-xs font-semibold"
                        >
                          <Camera className="w-4 h-4 text-[#FFC629]" />
                          <span>View Once Photo (Tap to view)</span>
                        </button>
                      ) : (
                        /* Sender View */
                        <div className="flex items-center gap-2 text-xs py-1 opacity-90 text-[#121110]">
                          <Camera className="w-4 h-4" />
                          <span>View Once Photo sent</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Metadata: Time and Status */}
                  <div
                    className={`flex items-center justify-end gap-1 text-[9px] mt-1 ${
                      m.isFromMe ? "text-[#121110]/70 font-semibold" : "text-[#959088]"
                    }`}
                  >
                    <span>
                      {new Date(m.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {m.isFromMe && (
                      <span className="inline-flex items-center ml-0.5" title={m.status}>
                        {m.status === "READ" ? (
                          <CheckCheck className="w-3.5 h-3.5 text-emerald-800 font-black stroke-[3]" />
                        ) : m.status === "DELIVERED" ? (
                          <CheckCheck className="w-3.5 h-3.5 text-black/60 stroke-[2.5]" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-black/50 stroke-[2]" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Hidden File Input for View Once Photo */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handlePhotoSelect}
        accept="image/*"
        className="hidden"
      />

      {/* Input Toolbar */}
      <footer className="px-4 py-2.5 border-t border-[#2e2c28] bg-[#161513] sticky bottom-0">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          {/* View Once Camera Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending}
            title="Send View Once Photo"
            className="p-2.5 rounded-lg bg-[#22201d] border border-[#35322d] text-[#FFC629] hover:bg-[#2a2723] transition active:scale-95 disabled:opacity-40"
          >
            <Camera className="w-5 h-5" />
          </button>

          {/* Text Input */}
          <input
            ref={textInputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-xs text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629]"
          />

          {/* Send Button */}
          <button
            type="submit"
            onMouseDown={(e) => e.preventDefault()}
            disabled={!inputText.trim()}
            className="p-2.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] transition active:scale-95 disabled:opacity-40 shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4 fill-current" />
          </button>
        </form>
      </footer>

      {/* Fullscreen Ephemeral View Once Viewer */}
      {activeStreamUrl && (
        <ViewOnceViewerModal
          streamUrl={activeStreamUrl}
          durationSeconds={10}
          onClose={() => setActiveStreamUrl(null)}
        />
      )}
      </div>
    </div>
  );
}
