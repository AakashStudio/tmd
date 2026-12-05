"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DiscoveryCandidate } from "@/hooks/useDiscovery";
import { ReplyModal } from "./ReplyModal";
import { VoiceNotePlayer } from "@/components/profile/VoiceNotePlayer";
import {
  X,
  Heart,
  Send,
  MoreHorizontal,
  Search,
  MessageSquare,
  Music,
  MapPin,
  Briefcase,
  GraduationCap,
  Ruler,
  Play,
  ArrowDown,
  ShieldCheck,
  Flag,
  UserX,
  Mic,
  Edit3,
  Sparkles,
} from "lucide-react";

interface ProfileDetailSheetProps {
  candidate: DiscoveryCandidate | null;
  isOpen: boolean;
  onClose: () => void;
  onLike: (options?: { comment?: string; replyType?: string; replyContext?: string }) => void;
  onPass: () => void;
  isOwnProfile?: boolean;
  onRecordVoice?: () => void;
}

export function ProfileDetailSheet({
  candidate,
  isOpen,
  onClose,
  onLike,
  onPass,
  isOwnProfile = false,
  onRecordVoice,
}: ProfileDetailSheetProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [replyConfig, setReplyConfig] = useState<{
    isOpen: boolean;
    replyType: "PHOTO" | "BIO" | "ESSENTIALS" | "PROMPT" | "ANTHEM";
    replyContext?: string;
  }>({
    isOpen: false,
    replyType: "PHOTO",
  });
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Lock background scroll when open so bottom nav and page don't scroll
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen || !candidate) return null;

  const photos =
    candidate.photos && candidate.photos.length > 0
      ? candidate.photos
      : [
          {
            id: "fallback",
            url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800",
            isPrimary: true,
            order: 0,
          },
        ];

  const currentPhoto = photos[photoIndex] || photos[0];

  const openReply = (
    replyType: "PHOTO" | "BIO" | "ESSENTIALS" | "PROMPT" | "ANTHEM",
    replyContext?: string
  ) => {
    if (isOwnProfile) return;
    setReplyConfig({
      isOpen: true,
      replyType,
      replyContext,
    });
  };

  const handleSendReply = async (
    message: string,
    replyType: string,
    replyContext?: string
  ) => {
    setIsSendingReply(true);
    try {
      await onLike({
        comment: message,
        replyType,
        replyContext,
      });
      setReplyConfig((prev) => ({ ...prev, isOpen: false }));
      onClose();
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleBlock = async () => {
    if (!confirm(`Are you sure you want to block ${candidate.name}? They will no longer be able to match or message you.`)) {
      return;
    }
    try {
      await fetch("/api/safety/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockedUserId: candidate.userId }),
      });
      setActionNotice(`${candidate.name} has been blocked.`);
      setTimeout(() => {
        setActionNotice(null);
        onPass();
        onClose();
      }, 1200);
    } catch {
      onPass();
      onClose();
    }
  };

  const handleReport = async () => {
    const details = prompt(`Why are you reporting ${candidate.name}? (e.g. Inappropriate messages, fake photos, scam)`);
    if (details === null) return; // User cancelled

    try {
      await fetch("/api/safety/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedUserId: candidate.userId,
          reason: "INAPPROPRIATE_BEHAVIOR",
          details: details.trim() || "Reported from profile preview",
          autoBlock: true,
        }),
      });
      setActionNotice(`Report submitted for ${candidate.name}. They have been blocked.`);
      setTimeout(() => {
        setActionNotice(null);
        onPass();
        onClose();
      }, 1500);
    } catch {
      onPass();
      onClose();
    }
  };

  const promptQ = candidate.promptQuestion || "I feel happiest when...";
  const promptA = candidate.promptAnswer || "I'm around dogs and away from drama.";
  const anthemTitle = candidate.anthemTitle || 'Tum Ho Toh (From "Saiyaara")';
  const anthemArtist = candidate.anthemArtist || "Vishal Mishra · Spotify";
  const anthemCover = candidate.anthemCoverUrl || "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200";

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#121110] text-[#F5F4F2] animate-in fade-in slide-in-from-bottom-6 duration-200">
      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="fixed top-5 inset-x-4 z-[120] max-w-sm mx-auto p-3.5 rounded-lg bg-[#191816] border border-[#322f2b] text-center text-xs font-semibold text-rose-300 shadow-xl animate-in fade-in">
          {actionNotice}
        </div>
      )}

      {/* Top Floating App Bar */}
      <div className="sticky top-0 inset-x-0 z-40 bg-[#121110]/90 backdrop-blur-md px-5 py-3.5 flex items-center justify-between border-b border-[#2e2c28]">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl font-bold tracking-tight">{candidate.name}</h1>
          <span className="text-2xl font-normal text-[#C9C6C1]">{candidate.age}</span>
          {candidate.isVerified && (
            <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0" />
          )}
          {isOwnProfile && (
            <span className="text-[10px] font-bold text-[#121110] bg-[#FFC629] px-2 py-0.5 rounded-md uppercase tracking-wider ml-1">
              Preview Mode
            </span>
          )}
        </div>

        {/* Down Collapse Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] text-[#F5F4F2] hover:bg-[#2b2824] flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
          title="Close Profile"
        >
          <ArrowDown className="w-5 h-5 stroke-[2.2]" />
        </button>
      </div>

      <div className="max-w-md mx-auto px-4 pt-3 pb-40 space-y-3.5">
        {/* 1. Large Photo View (Redwood 10px card) */}
        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#191816] shadow-lg border border-[#2e2c28]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentPhoto.url}
            alt={candidate.name}
            className="w-full h-full object-cover"
          />

          {/* Photo Tap Zones for Next/Prev */}
          <div className="absolute inset-0 flex">
            <div
              className="w-1/2 h-full cursor-pointer"
              onClick={() =>
                setPhotoIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1))
              }
            />
            <div
              className="w-1/2 h-full cursor-pointer"
              onClick={() =>
                setPhotoIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0))
              }
            />
          </div>

          {/* Gradient Overlay for bottom text clarity */}
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

          {/* Story-style Photo Pagination Indicators */}
          {photos.length > 1 && (
            <div className="absolute top-3 inset-x-3 flex gap-1 z-20 pointer-events-none">
              {photos.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-all ${
                    idx === photoIndex
                      ? "bg-white shadow-sm"
                      : "bg-white/30 backdrop-blur-sm"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Bottom Overlay: Voice Note Player / Record Prompt (Left) + Reply Button (Right) */}
          <div className="absolute bottom-4 inset-x-3.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
            {/* Left: Voice Note Player or Record Button if user's own profile */}
            {candidate.voicePromptUrl ? (
              <div className="pointer-events-auto flex-1 min-w-0 max-w-[calc(100%-80px)]">
                <VoiceNotePlayer
                  url={candidate.voicePromptUrl}
                  durationSeconds={candidate.voicePromptDuration || 10}
                  candidateName={candidate.name}
                  compact={true}
                  className="w-full shadow-2xl backdrop-blur-xl bg-black/85 border-amber-400/50"
                />
              </div>
            ) : isOwnProfile ? (
              <div className="pointer-events-auto flex-1 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRecordVoice?.();
                  }}
                  className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] hover:brightness-105 text-black font-black text-xs shadow-2xl active:scale-95 transition cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-black animate-pulse" />
                  <span>+ Record Voice Note</span>
                </button>
              </div>
            ) : null}

            {/* Right: Reply button (Only for other profiles) */}
            {!isOwnProfile && (
              <button
                type="button"
                onClick={() => openReply("PHOTO", `${candidate.name}'s photo`)}
                className="pointer-events-auto ml-auto shrink-0 px-3.5 py-1.5 rounded-full bg-white/95 text-zinc-900 hover:bg-white shadow-xl flex items-center gap-1.5 text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-sky-500 fill-sky-500 rotate-[-25deg]" />
                <span>Reply</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Looking for Card */}
        <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#A8A39B] font-medium">
            <Search className="w-3.5 h-3.5" />
            <span>Looking for</span>
          </div>
          <p className="text-base font-bold text-[#F5F4F2]">
            {candidate.relationshipIntention
              ? candidate.relationshipIntention.replace(/_/g, " ")
              : "Long-term partner"}
          </p>
        </div>

        {/* 3. About Me Card */}
        <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-2.5">
          <div className="flex items-center justify-between text-[#A8A39B]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9C6C1]">
              <span className="text-sm font-serif">❝</span>
              <span>About me</span>
            </div>
            {!isOwnProfile && (
              <button
                type="button"
                onClick={handleReport}
                title="Report or flag content"
                className="text-[#959088] hover:text-rose-400 transition cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-sm text-[#E5E2DC] leading-relaxed font-normal">
            {candidate.bio ||
              "I'm at a stage in life where effort, honesty, and emotional availability matter more than games or mixed signals. I want a relationship where we support each other, grow together, and still find little reasons to fall for each other every day. ❤️"}
          </p>

          {!isOwnProfile && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => openReply("BIO", candidate.bio || "About me")}
                className="px-3.5 py-1.5 rounded-lg bg-[#252320] text-[#F5F4F2] hover:bg-[#2f2c28] shadow-sm flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 border border-[#3a3630]"
              >
                <Send className="w-3.5 h-3.5 text-sky-400 fill-sky-400 rotate-[-25deg]" />
                <span>Reply</span>
              </button>
            </div>
          )}
        </div>

        {/* 4. Essentials Card */}
        <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-2.5">
          <div className="flex items-center justify-between text-[#A8A39B]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9C6C1]">
              <MessageSquare className="w-3.5 h-3.5 text-[#A8A39B]" />
              <span>Essentials</span>
            </div>
            {!isOwnProfile && (
              <button
                type="button"
                onClick={handleReport}
                title="Report or flag content"
                className="text-[#959088] hover:text-rose-400 transition cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-2 text-sm text-[#E5E2DC]">
            {candidate.gender && (
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 text-center text-[#FFC629] font-bold leading-none">
                  {["female", "woman", "girl"].includes(candidate.gender.toLowerCase()) ? "♀" : "♂"}
                </span>
                <span>Gender: <strong className="text-[#F5F4F2] font-semibold">{candidate.gender}</strong></span>
              </div>
            )}
            {isOwnProfile && (candidate as any).interestedIn && (
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" />
                <span>Interested In: <strong className="text-[#F5F4F2] font-semibold">{(candidate as any).interestedIn}</strong></span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#959088]" />
              <span>11 kilometers away • {candidate.city}</span>
            </div>
            {candidate.profession && (
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#959088]" />
                <span>{candidate.profession}</span>
              </div>
            )}
            {candidate.education && (
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#959088]" />
                <span>{candidate.education}</span>
              </div>
            )}
            {candidate.height && (
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#959088]" />
                <span>{candidate.height} cm</span>
              </div>
            )}
          </div>

          {!isOwnProfile && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => openReply("ESSENTIALS", `11 kilometers away in ${candidate.city}`)}
                className="px-3.5 py-1.5 rounded-lg bg-[#252320] text-[#F5F4F2] hover:bg-[#2f2c28] shadow-sm flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 border border-[#3a3630]"
              >
                <Send className="w-3.5 h-3.5 text-sky-400 fill-sky-400 rotate-[-25deg]" />
                <span>Reply</span>
              </button>
            </div>
          )}
        </div>

        {/* Interests & Passions (Tags) Card */}
        {candidate.interests && candidate.interests.length > 0 && (
          <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-3">
            <div className="flex items-center justify-between text-[#A8A39B]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9C6C1]">
                <Sparkles className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Interests & Passions</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {candidate.interests.map((interest) => (
                <span
                  key={interest.id}
                  className="px-3 py-1.5 rounded-md bg-[#22201d] border border-[#35322d] text-xs font-semibold text-[#E5E2DC] flex items-center gap-1.5"
                >
                  {interest.icon ? <span>{interest.icon}</span> : <span>✨</span>}
                  <span>{interest.name}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 5. Prompt Card */}
        <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-2.5">
          <div className="flex items-center justify-between text-[#A8A39B]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9C6C1]">
              <span className="text-sm font-serif">❝</span>
              <span>{promptQ}</span>
            </div>
            {!isOwnProfile && (
              <button
                type="button"
                onClick={handleReport}
                title="Report or flag content"
                className="text-[#959088] hover:text-rose-400 transition cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-lg font-bold text-[#F5F4F2] leading-snug">
            {promptA}
          </p>

          {!isOwnProfile && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => openReply("PROMPT", `${promptQ} ${promptA}`)}
                className="px-3.5 py-1.5 rounded-lg bg-[#252320] text-[#F5F4F2] hover:bg-[#2f2c28] shadow-sm flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 border border-[#3a3630]"
              >
                <Send className="w-3.5 h-3.5 text-sky-400 fill-sky-400 rotate-[-25deg]" />
                <span>Reply</span>
              </button>
            </div>
          )}
        </div>

        {/* 6. My Anthem Card */}
        <div className="p-4 rounded-xl bg-[#191816] border border-[#2e2c28] space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9C6C1]">
            <Music className="w-3.5 h-3.5 text-[#A8A39B]" />
            <span>My anthem</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Album Cover with Play button */}
            <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#2e2c28] bg-[#22201d] group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={anthemCover}
                alt={anthemTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <div className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 text-black fill-black ml-0.5" />
                </div>
              </div>
            </div>

            {/* Song & Artist Info */}
            <div className="flex-1 min-w-0 space-y-0.5">
              <h4 className="font-bold text-sm text-[#F5F4F2] truncate">
                {anthemTitle}
              </h4>
              <div className="flex items-center gap-1.5 text-xs text-[#A8A39B] truncate">
                <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#1DB954] text-black font-bold text-[9px] flex items-center justify-center">
                  ●
                </span>
                <span className="truncate">{anthemArtist}</span>
              </div>
            </div>
          </div>

          {!isOwnProfile && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => openReply("ANTHEM", anthemTitle)}
                className="px-3.5 py-1.5 rounded-lg bg-[#252320] text-[#F5F4F2] hover:bg-[#2f2c28] shadow-sm flex items-center gap-1.5 text-xs font-semibold transition active:scale-95 border border-[#3a3630]"
              >
                <Send className="w-3.5 h-3.5 text-sky-400 fill-sky-400 rotate-[-25deg]" />
                <span>Reply</span>
              </button>
            </div>
          )}
        </div>

        {/* 7. Block & Report Buttons (Only when viewing other users) */}
        {!isOwnProfile && (
          <>
            <button
              type="button"
              onClick={handleBlock}
              className="w-full py-3.5 rounded-lg bg-[#22201d] hover:bg-[#2a2723] text-[#E5E2DC] text-sm font-semibold transition flex items-center justify-center gap-2 border border-[#35322d] active:scale-[0.99] cursor-pointer"
            >
              <UserX className="w-4 h-4 text-[#A8A39B]" />
              <span>Block {candidate.name}</span>
            </button>

            <button
              type="button"
              onClick={handleReport}
              className="w-full py-3.5 rounded-lg bg-[#22201d] hover:bg-[#2a2723] text-rose-400 text-sm font-semibold transition flex items-center justify-center gap-2 border border-[#35322d] active:scale-[0.99] cursor-pointer"
            >
              <Flag className="w-4 h-4 text-rose-500" />
              <span>Report {candidate.name}</span>
            </button>
          </>
        )}

        {/* 8. Own Profile Preview Actions (Close & Edit) */}
        {isOwnProfile && (
          <div className="pt-2 pb-8 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-lg bg-[#22201d] hover:bg-[#2a2723] text-[#E5E2DC] text-sm font-semibold transition flex items-center justify-center gap-2 border border-[#35322d] active:scale-[0.99] cursor-pointer shadow-sm"
            >
              <X className="w-4 h-4" />
              <span>Close Preview</span>
            </button>
            <Link
              href="/settings/edit-profile"
              className="flex-1 py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </Link>
          </div>
        )}
      </div>

      {/* 9. Floating Bottom Pass & Like Bar (Only when viewing other users on Discovery) */}
      {!isOwnProfile && (
        <div className="fixed bottom-6 inset-x-0 z-[110] flex items-center justify-center gap-8 pointer-events-none">
          <button
            type="button"
            onClick={() => {
              onPass();
              onClose();
            }}
            className="w-14 h-14 rounded-full bg-[#191816]/95 hover:bg-[#252320] border border-[#35322d] text-[#F5F4F2] shadow-lg flex items-center justify-center pointer-events-auto transition active:scale-90 cursor-pointer"
            title="Pass"
          >
            <X className="w-6 h-6 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => {
              onLike();
              onClose();
            }}
            className="w-14 h-14 rounded-full bg-[#191816]/95 hover:bg-[#252320] border border-[#35322d] text-rose-500 shadow-lg flex items-center justify-center pointer-events-auto transition active:scale-90 cursor-pointer"
            title="Like"
          >
            <Heart className="w-7 h-7 fill-rose-500 text-rose-500" />
          </button>
        </div>
      )}

      {/* Reply Modal */}
      <ReplyModal
        isOpen={replyConfig.isOpen}
        onClose={() => setReplyConfig((prev) => ({ ...prev, isOpen: false }))}
        targetName={candidate.name}
        replyType={replyConfig.replyType}
        replyContext={replyConfig.replyContext}
        onSend={handleSendReply}
        isSending={isSendingReply}
      />
    </div>
  );
}
