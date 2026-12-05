"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BottomNav } from "@/components/navigation/BottomNav";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { MessageCircle, Heart, ShieldCheck, Search, Sparkles, Lock, Check, X, Send } from "lucide-react";
import Link from "next/link";

interface MatchItem {
  matchId: string;
  conversationId: string | null;
  matchedAt: string;
  partner: {
    userId: string;
    name: string;
    age: number;
    city: string;
    photoUrl: string | null;
    isVerified: boolean;
  };
  lastMessage: {
    id: string;
    content: string;
    senderId: string;
    createdAt: string;
    isFromMe: boolean;
    status: string;
  } | null;
}

interface PreMatchRequest {
  id: string;
  createdAt: string;
  comment: string | null;
  replyType: string;
  replyContext: string | null;
  sender: {
    id: string;
    name: string;
    age: number;
    city: string;
    bio: string | null;
    profession: string | null;
    education: string | null;
    height: number | null;
    relationshipIntention: string;
    isVerified: boolean;
    photoUrl: string | null;
  };
}

interface HistoryProfile {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: string;
  city: string;
  profession: string | null;
  relationshipIntention: string;
  photoUrl: string | null;
  isVerified: boolean;
  status: string;
  statusLabel: string;
  comment?: string | null;
  createdAt: string;
}

export default function ChatPage() {
  const router = useRouter();

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [requests, setRequests] = useState<PreMatchRequest[]>([]);
  const [likedProfiles, setLikedProfiles] = useState<HistoryProfile[]>([]);
  const [passedProfiles, setPassedProfiles] = useState<HistoryProfile[]>([]);
  const [isLoadingLiked, setIsLoadingLiked] = useState<boolean>(true);
  const [isLoadingPassed, setIsLoadingPassed] = useState<boolean>(true);
  const [isPaid, setIsPaid] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"REQUESTS" | "MATCHES" | "CHAT" | "LIKED" | "PASSED">("CHAT");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const loadHistory = async (type: "liked" | "passed", silent = false) => {
    try {
      if (!silent) {
        if (type === "liked") setIsLoadingLiked(true);
        if (type === "passed") setIsLoadingPassed(true);
      }
      const res = await fetch(`/api/discovery/history?type=${type}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (type === "liked") setLikedProfiles(data.items || []);
        if (type === "passed") setPassedProfiles(data.items || []);
      }
    } catch (e) {
      console.error(`Failed to load ${type} history:`, e);
    } finally {
      if (type === "liked") setIsLoadingLiked(false);
      if (type === "passed") setIsLoadingPassed(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get("tab") as any;
      if (["REQUESTS", "MATCHES", "CHAT", "LIKED", "PASSED"].includes(tabParam)) {
        setActiveTab(tabParam);
        sessionStorage.setItem("tmd_chat_tab", tabParam);
        return;
      }
      const saved = sessionStorage.getItem("tmd_chat_tab") as any;
      if (["REQUESTS", "MATCHES", "CHAT", "LIKED", "PASSED"].includes(saved)) {
        setActiveTab(saved);
      }
    }
  }, []);

  const switchTab = (tab: "REQUESTS" | "MATCHES" | "CHAT" | "LIKED" | "PASSED") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("tmd_chat_tab", tab);
    }
  };

  useEffect(() => {
    if (activeTab === "LIKED") {
      loadHistory("liked", likedProfiles.length > 0);
    } else if (activeTab === "PASSED") {
      loadHistory("passed", passedProfiles.length > 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    async function loadData() {
      try {
        const [matchesRes, requestsRes] = await Promise.all([
          fetch("/api/matches", { cache: "no-store" }),
          fetch("/api/chat/requests", { cache: "no-store" }),
          loadHistory("liked"),
          loadHistory("passed"),
        ]);

        if (matchesRes.ok) {
          const data = await matchesRes.json();
          setMatches(data.matches || []);
        }

        if (requestsRes.ok) {
          const reqData = await requestsRes.json();
          setRequests(reqData.requests || []);
          if (typeof reqData.isPaid === "boolean") {
            setIsPaid(reqData.isPaid);
          }
        }
      } catch (err) {
        console.error("Failed to load chat data:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleAcceptRequest = async (likeId: string) => {
    setActionInProgress(likeId);
    try {
      const res = await fetch("/api/chat/accept-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ likeId }),
      });
      if (!res.ok) throw new Error("Failed to accept request");
      const data = await res.json();
      setRequests((prev) => prev.filter((r) => r.id !== likeId));
      if (data.conversationId) {
        router.push(`/chat/${data.conversationId}?from=REQUESTS`);
      }
    } catch (err: any) {
      alert(err.message || "Failed to accept request");
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDeclineRequest = async (likeId: string) => {
    setActionInProgress(likeId);
    try {
      const res = await fetch("/api/chat/decline-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ likeId }),
      });
      if (!res.ok) throw new Error("Failed to decline request");
      setRequests((prev) => prev.filter((r) => r.id !== likeId));
    } catch (err: any) {
      alert(err.message || "Failed to decline request");
    } finally {
      setActionInProgress(null);
    }
  };

  const conversations = matches.filter((m) => Boolean(m.lastMessage));

  const filteredConversations = conversations.filter((c) =>
    c.partner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTimestamp = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-xl relative box-border overflow-hidden flex flex-col pb-24">
        {/* Top Header */}
      <header className="px-5 py-4 border-b border-[#2e2c28] flex items-center justify-between sticky top-0 bg-[#191816]/95 backdrop-blur-md z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FFC629] flex items-center justify-center text-[#121110] font-bold text-sm shadow-sm">
            <MessageCircle className="w-4 h-4 fill-current" />
          </div>
          <h1 className="font-bold text-lg tracking-tight text-[#F5F4F2]">Messages & Matches</h1>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-md bg-[#22201d] border border-[#35322d] text-[#C9C6C1] font-semibold">
          {matches.length} Total
        </span>
      </header>

      {/* Navigation Tab Switcher: CHAT | MATCHES | REQUESTS | LIKED | PASSED */}
      <div className="flex border-b border-[#2e2c28] bg-[#141311] text-xs font-semibold px-2 sticky top-14 z-20 overflow-x-auto scrollbar-none whitespace-nowrap">
        <button
          type="button"
          onClick={() => switchTab("CHAT")}
          className={`py-2.5 px-3 text-center transition-all shrink-0 ${
            activeTab === "CHAT"
              ? "text-[#FFC629] border-b-2 border-[#FFC629]"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          CHAT ({conversations.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab("MATCHES")}
          className={`py-2.5 px-3 text-center transition-all shrink-0 ${
            activeTab === "MATCHES"
              ? "text-[#FFC629] border-b-2 border-[#FFC629]"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          MATCHES ({matches.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab("REQUESTS")}
          className={`py-2.5 px-3 text-center transition-all flex items-center justify-center gap-1.5 shrink-0 ${
            activeTab === "REQUESTS"
              ? "text-[#FFC629] border-b-2 border-[#FFC629]"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          <span>REQUESTS</span>
          {requests.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#FFC629] text-[#121110] text-[10px] font-bold">
              {requests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => switchTab("LIKED")}
          className={`py-2.5 px-3 text-center transition-all shrink-0 ${
            activeTab === "LIKED"
              ? "text-[#FFC629] border-b-2 border-[#FFC629]"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          LIKED PROFILES
        </button>
        <button
          type="button"
          onClick={() => switchTab("PASSED")}
          className={`py-2.5 px-3 text-center transition-all shrink-0 ${
            activeTab === "PASSED"
              ? "text-[#FFC629] border-b-2 border-[#FFC629]"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          PASSED
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 flex flex-col px-5 py-3">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-7 h-7 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A8A39B]">Loading your dating connections...</p>
          </div>
        ) : activeTab === "REQUESTS" ? (
          /* TAB 1: INCOMING PRE-MATCH REQUESTS */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#A8A39B] px-1">
              <span>Notes sent to you before matching</span>
              <span>{requests.length} pending</span>
            </div>

            {requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-4 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#22201d] border border-[#35322d] flex items-center justify-center text-[#FFC629]">
                  <Send className="w-6 h-6 rotate-[-20deg]" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-[#F5F4F2] text-sm">No Incoming Notes Yet</h3>
                  <p className="text-xs text-[#A8A39B] max-w-xs leading-relaxed">
                    When someone sends you a reply or note from your profile, they will appear here. If you like their note, accept to start chatting!
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-3 shadow-sm"
                  >
                    {/* Sender Header */}
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#3a3630] bg-[#191816] shrink-0">
                        <UserAvatar src={req.sender.photoUrl} alt={req.sender.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-sm text-[#F5F4F2] truncate">
                            {req.sender.name}
                          </h4>
                          <span className="text-xs text-[#A8A39B] font-normal">
                            {req.sender.age}
                          </span>
                          {req.sender.isVerified && (
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          )}
                        </div>
                        <span className="text-[11px] text-[#A8A39B] block truncate">
                          📍 {req.sender.city}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#959088] shrink-0">
                        {formatTimestamp(req.createdAt)}
                      </span>
                    </div>

                    {/* Pre-Match Message Bubble */}
                    <div className="p-3 rounded-lg bg-[#191816] border border-[#2e2c28] space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-400">
                        <Send className="w-3 h-3 rotate-[-25deg]" />
                        <span>Replied to {req.replyType.toLowerCase()}</span>
                      </div>

                      {req.replyContext && (
                        <p className="text-[11px] text-[#A8A39B] italic line-clamp-1 border-l-2 border-[#FFC629]/80 pl-2">
                          "{req.replyContext}"
                        </p>
                      )}

                      {isPaid ? (
                        <p className="text-sm text-[#F5F4F2] font-medium leading-relaxed">
                          "{req.comment || "Sent you a like!"}"
                        </p>
                      ) : req.comment ? (
                        <div className="relative p-2.5 rounded-lg bg-[#141311] border border-[#2e2c28] text-center space-y-1.5">
                          <p className="text-xs text-[#C9C6C1] blur-sm select-none">
                            "Hey! Really loved your photo, hope we can connect soon..."
                          </p>
                          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#FFC629]">
                            <Lock className="w-3 h-3" />
                            <span>Subscriber Feature: Unlock Pre-Match Notes</span>
                          </div>
                          <Link
                            href="/plan"
                            className="inline-block py-1.5 px-3 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[11px] font-bold text-[#121110] shadow-sm"
                          >
                            Upgrade Plan →
                          </Link>
                        </div>
                      ) : (
                        <p className="text-xs text-[#C9C6C1] font-medium">
                          Sent you a like! Accept to start chatting.
                        </p>
                      )}
                    </div>

                    {/* Action Buttons: Accept / Decline */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDeclineRequest(req.id)}
                        disabled={actionInProgress === req.id}
                        className="flex-1 py-2 rounded-lg bg-[#2a2723] hover:bg-[#35322d] border border-[#3a3630] text-[#E5E2DC] text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAcceptRequest(req.id)}
                        disabled={actionInProgress === req.id}
                        className="flex-1 py-2 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm disabled:opacity-50"
                      >
                        {actionInProgress === req.id ? (
                          <div className="w-3.5 h-3.5 border-2 border-[#121110] border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Heart className="w-3.5 h-3.5 fill-current" />
                            <span>Accept & Match</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "MATCHES" ? (
          /* TAB 2: MATCHES GRID */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#A8A39B] px-1">
              <span>Your mutual matches</span>
              <span>Tap a match to message</span>
            </div>

            {matches.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center space-y-3.5">
                <div className="w-14 h-14 rounded-full bg-[#22201d] border border-[#35322d] flex items-center justify-center text-[#FFC629]">
                  <Heart className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-[#F5F4F2]">No Matches Yet</h2>
                  <p className="text-xs text-[#A8A39B] max-w-xs leading-relaxed">
                    When you and another member like each other, they will appear here and you can start chatting!
                  </p>
                </div>
                <Link
                  href="/"
                  className="py-2.5 px-5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] font-bold text-xs text-[#121110] shadow-sm transition"
                >
                  Start Exploring Profiles →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {matches.map((m) => (
                  <div
                    key={m.matchId}
                    onClick={() => {
                      const id = m.conversationId || m.matchId;
                      if (id) router.push(`/chat/${id}?from=MATCHES`);
                    }}
                    className="group relative rounded-xl overflow-hidden bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/60 transition cursor-pointer flex flex-col aspect-[4/5] shadow-sm"
                  >
                    {/* Photo */}
                    <UserAvatar
                      src={m.partner.photoUrl}
                      alt={m.partner.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      iconClassName="w-16 h-16 text-[#959088]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

                    {/* Info Overlay */}
                    <div className="absolute bottom-2.5 inset-x-2.5 text-white space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm drop-shadow">{m.partner.name}</span>
                        <span className="text-xs text-[#C9C6C1] font-normal">{m.partner.age}</span>
                        {m.partner.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        )}
                      </div>
                      <span className="text-[10px] text-[#C9C6C1] block truncate">📍 {m.partner.city}</span>

                      <button
                        type="button"
                        className="w-full mt-1.5 py-1.5 px-2 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-[11px] font-bold text-center transition"
                      >
                        {m.lastMessage ? "Open Chat" : "Say Hi 💬"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "CHAT" ? (
          /* TAB 3: CHAT CONVERSATIONS LIST */
          <div className="space-y-3">
            {conversations.length > 3 && (
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#959088]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-xs text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629]"
                />
              </div>
            )}

            {filteredConversations.length === 0 ? (
              <div className="text-center py-12 text-[#959088] text-xs space-y-3">
                <p>No active conversations yet.</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("MATCHES")}
                    className="text-[#FFC629] font-semibold underline text-xs cursor-pointer"
                  >
                    View Matches ({matches.length})
                  </button>
                  <span className="text-[#6e6a63]">•</span>
                  <Link
                    href="/"
                    className="text-[#FFC629] font-semibold underline text-xs"
                  >
                    Explore Profiles 🔥
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-1 divide-y divide-[#2e2c28]/70">
                {filteredConversations.map((c) => (
                  <div
                    key={c.matchId}
                    onClick={() => {
                      const id = c.conversationId || c.matchId;
                      if (id) router.push(`/chat/${id}?from=CHAT`);
                    }}
                    className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[#22201d] cursor-pointer transition active:scale-[0.99]"
                  >
                    {/* Avatar */}
                    <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 border border-[#35322d] bg-[#22201d]">
                      <UserAvatar src={c.partner.photoUrl} alt={c.partner.name} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#F5F4F2] truncate">
                            {c.partner.name}
                          </span>
                          {c.partner.isVerified && (
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          )}
                        </div>
                        {c.lastMessage && (
                          <span className="text-[10px] text-[#959088] shrink-0">
                            {formatTimestamp(c.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <p
                          className={`text-xs truncate ${
                            !c.lastMessage?.isFromMe && c.lastMessage?.status !== "READ"
                              ? "text-[#F5F4F2] font-semibold"
                              : "text-[#A8A39B]"
                          }`}
                        >
                          {c.lastMessage?.isFromMe && (
                            <span className="text-[#959088]">You: </span>
                          )}
                          {c.lastMessage?.content || "Say hello!"}
                        </p>

                        {!c.lastMessage?.isFromMe && c.lastMessage?.status !== "READ" && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FFC629] shrink-0 ml-2" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "LIKED" ? (
          /* TAB 4: LIKED PROFILES HISTORY */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#A8A39B] px-1">
              <span>Profiles you have liked</span>
              <span>{likedProfiles.length} total</span>
            </div>

            {isLoadingLiked && likedProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2">
                <div className="w-6 h-6 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
                <span className="text-xs text-[#A8A39B]">Loading liked profiles...</span>
              </div>
            ) : likedProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#22201d] border border-[#35322d] flex items-center justify-center text-rose-400">
                  <Heart className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#F5F4F2]">No Liked Profiles Yet</h3>
                  <p className="text-xs text-[#A8A39B] max-w-xs">
                    When you swipe right or send a note on someone, they will appear here.
                  </p>
                </div>
                <Link
                  href="/"
                  className="px-4 py-2 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-xs font-bold"
                >
                  Start Swiping
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {likedProfiles.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#22201d] border border-[#35322d] flex items-center gap-3.5 hover:border-[#FFC629]/40 transition"
                  >
                    <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 border border-[#35322d] bg-[#191816]">
                      <UserAvatar src={p.photoUrl} alt={p.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#F5F4F2] truncate">{p.name}, {p.age}</span>
                          {p.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        </div>
                        <span className="text-[10px] text-[#959088]">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="text-xs text-[#A8A39B] flex items-center gap-2 truncate">
                        <span>{["female", "woman", "girl"].includes(p.gender.toLowerCase()) ? "♀" : "♂"} {p.gender}</span>
                        <span>•</span>
                        <span>📍 {p.city}</span>
                        {p.profession && (
                          <>
                            <span>•</span>
                            <span className="truncate">💼 {p.profession}</span>
                          </>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            p.status === "ACCEPTED"
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-amber-500/10 text-[#FFC629] border border-amber-500/25"
                          }`}
                        >
                          {p.statusLabel}
                        </span>
                        {p.comment && (
                          <span className="text-[11px] text-[#A8A39B] italic truncate">
                            &quot;{p.comment}&quot;
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* TAB 5: PASSED / REJECTED PROFILES HISTORY */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#A8A39B] px-1">
              <span>Profiles you skipped or passed</span>
              <span>{passedProfiles.length} total</span>
            </div>

            {isLoadingPassed && passedProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2">
                <div className="w-6 h-6 rounded-full border-2 border-[#959088] border-t-transparent animate-spin" />
                <span className="text-xs text-[#A8A39B]">Loading passed profiles...</span>
              </div>
            ) : passedProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#22201d] border border-[#35322d] flex items-center justify-center text-[#A8A39B]">
                  <X className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#F5F4F2]">No Passed Profiles</h3>
                  <p className="text-xs text-[#A8A39B] max-w-xs">
                    When you swipe left on a profile, they will be listed here.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {passedProfiles.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#22201d]/70 border border-[#2e2c28] flex items-center gap-3.5 hover:border-[#3a3630] transition opacity-85 hover:opacity-100"
                  >
                    <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 border border-[#35322d] bg-[#191816]">
                      <UserAvatar src={p.photoUrl} alt={p.name} className="w-full h-full object-cover grayscale" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#F5F4F2] truncate">{p.name}, {p.age}</span>
                          {p.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        </div>
                        <span className="text-[10px] text-[#959088]">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="text-xs text-[#A8A39B] flex items-center gap-2 truncate">
                        <span>{["female", "woman", "girl"].includes(p.gender.toLowerCase()) ? "♀" : "♂"} {p.gender}</span>
                        <span>•</span>
                        <span>📍 {p.city}</span>
                        {p.profession && (
                          <>
                            <span>•</span>
                            <span className="truncate">💼 {p.profession}</span>
                          </>
                        )}
                      </div>
                      <div className="mt-1">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#191816] text-[#A8A39B] border border-[#35322d]">
                          {p.statusLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <BottomNav />
      </div>
    </div>
  );
}
