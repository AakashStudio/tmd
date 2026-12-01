"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { BottomNav } from "@/components/navigation/BottomNav";
import { ProfileDetailSheet } from "@/components/discovery/ProfileDetailSheet";
import { LocationPickerModal } from "@/components/profile/LocationPickerModal";
import { VoiceNotePlayer } from "@/components/profile/VoiceNotePlayer";
import { VoiceNoteRecorder } from "@/components/profile/VoiceNoteRecorder";
import { DiscoveryCandidate } from "@/hooks/useDiscovery";
import {
  User,
  Settings as SettingsIcon,
  ShieldCheck,
  ChevronRight,
  Plus,
  Edit2,
  Sparkles,
  Camera,
  Music,
  LogOut,
  X,
  Eye,
  Check,
  CheckCheck,
  Heart,
  Mic,
  Lock,
  MapPin,
  Compass,
  Download,
  Trash2,
} from "lucide-react";

const POPULAR_MOODS = [
  "☕ Looking for coffee & deep talks",
  "🍕 Casual dinner, good food & chill",
  "🏔️ Spontaneous outdoor adventure",
  "🍸 Nightlife, drinks & partying",
  "🎬 Movie marathon & chill popcorn",
  "🛋️ Cozy, low-key conversations",
  "🏃 Workout or morning run buddy",
  "🎨 Art gallery, museum & exhibitions",
  "🏎️ Late night drive & chai tapri",
  "🤍 Looking for something real & long-term",
  "✨ Just exploring & meeting fun people",
  "📚 Bookstore hopping & quiet vibes",
];

const POPULAR_MUSIC_TAGS = [
  "🎧 Bollywood",
  "🪕 Punjabi Pop",
  "🎤 Hip Hop / Rap",
  "🎹 Lo-Fi Beats",
  "🎶 Indie Pop",
  "🪘 Acoustic / Unplugged",
  "💖 Romantic Melodies",
  "🎸 Rock / Classic Rock",
  "🎛️ EDM & House",
  "🕯️ Sufi & Ghazal",
  "🕺 Techno & Rave",
  "🌟 K-Pop",
  "🥁 R&B / Soul",
  "🎷 Jazz & Blues",
  "📻 Old Retro Classics",
  "⚡ Heavy Metal",
  "🌍 International Pop",
  "🎼 Classical & Instrumental",
  "🕊️ Devotional & Spiritual",
  "🏖️ Reggae & Chill",
  "🌸 Gujarati Beats",
  "🎙️ Bhojpuri Hits",
  "🎻 South Indian Hits",
];

export default function ProfileHubPage() {
  const router = useRouter();
  const { user, logout, isLoading: authLoading } = useAuth();
  const { profile, entitlements, updateProfile, addPhoto, isLoading: profileLoading } = useProfile();

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSettingsDrawerOpen, setIsSettingsDrawerOpen] = useState(false);
  const [activeQuickEdit, setActiveQuickEdit] = useState<
    "LIVING_IN" | "HEIGHT" | "JOB" | "EDUCATION" | "ABOUT_ME" | "MOOD" | "INTERESTS" | "MUSIC" | null
  >(null);

  const [quickInputVal, setQuickInputVal] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [uploadToast, setUploadToast] = useState<string | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  const canReplaceVoice = true;

  // Selected tags for Interests and Music
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);
  const [availableInterests, setAvailableInterests] = useState<
    Array<{ id: string; name: string; icon?: string | null; category?: string | null }>
  >([]);
  const [selectedMusicList, setSelectedMusicList] = useState<string[]>([]);
  const [readReceipts, setReadReceipts] = useState<boolean>(true);
  const [isTogglingReadReceipts, setIsTogglingReadReceipts] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Read Receipts setting on mount
  useEffect(() => {
    fetch("/api/user/read-receipts")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setReadReceipts(data.readReceiptsEnabled);
        }
      })
      .catch(() => {});
  }, []);

  const handleToggleReadReceipts = async () => {
    if (!entitlements?.isPro && !entitlements?.isPaid) {
      alert("Read Receipts control is exclusive to TMD PRO members. Upgrade to PRO to toggle read receipts.");
      return;
    }
    try {
      setIsTogglingReadReceipts(true);
      const nextVal = !readReceipts;
      const res = await fetch("/api/user/read-receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update read receipts");
      setReadReceipts(nextVal);
      setUploadToast(data.message);
      setTimeout(() => setUploadToast(null), 3000);
    } catch (e: any) {
      alert(e.message || "Failed to update read receipts");
    } finally {
      setIsTogglingReadReceipts(false);
    }
  };

  // Fetch all catalog interests once on mount
  useEffect(() => {
    fetch("/api/catalogs")
      .then((res) => res.json())
      .then((data) => {
        if (data?.interests?.length) {
          setAvailableInterests(data.interests);
        }
      })
      .catch((err) => console.error("Failed to load catalog interests:", err));
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const handleDirectUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if ((profile?.photos?.length || 0) >= 6) {
      alert("You already have 6 photos (maximum limit). Edit photos to replace.");
      return;
    }

    try {
      setIsUploadingPhoto(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to upload photo");
      }

      await addPhoto(data.url);
      setUploadToast("Photo uploaded successfully! 🎉");
      setTimeout(() => setUploadToast(null), 3000);
    } catch (err: any) {
      alert(err.message || "Failed to upload photo");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const openQuickEdit = (
    type: "LIVING_IN" | "HEIGHT" | "JOB" | "EDUCATION" | "ABOUT_ME" | "MOOD" | "INTERESTS" | "MUSIC"
  ) => {
    setActiveQuickEdit(type);
    if (!profile) return;
    if (type === "LIVING_IN") setQuickInputVal(profile.city || "");
    if (type === "HEIGHT") setQuickInputVal(profile.height ? String(profile.height) : "");
    if (type === "JOB") setQuickInputVal(profile.profession || "");
    if (type === "EDUCATION") setQuickInputVal(profile.education || "");
    if (type === "ABOUT_ME") setQuickInputVal(profile.bio || "");
    if (type === "MOOD") {
      setQuickInputVal(profile.promptAnswer || "");
    }
    if (type === "INTERESTS") {
      const currentIds = (profile.interests || []).map((pi) => pi.interest.id);
      setSelectedInterestIds(currentIds.slice(0, 5));
    }
    if (type === "MUSIC") {
      const currentMusicStr = profile.anthemTitle || "";
      const parsed = currentMusicStr
        ? currentMusicStr.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
      setSelectedMusicList(parsed.slice(0, 5));
    }
  };

  const toggleInterest = (id: string) => {
    if (selectedInterestIds.includes(id)) {
      setSelectedInterestIds((prev) => prev.filter((i) => i !== id));
    } else {
      if (selectedInterestIds.length >= 5) {
        alert("You can select up to 5 interests maximum.");
        return;
      }
      setSelectedInterestIds((prev) => [...prev, id]);
    }
  };

  const toggleMusic = (tag: string) => {
    if (selectedMusicList.includes(tag)) {
      setSelectedMusicList((prev) => prev.filter((m) => m !== tag));
    } else {
      if (selectedMusicList.length >= 5) {
        alert("You can select up to 5 music styles maximum.");
        return;
      }
      setSelectedMusicList((prev) => [...prev, tag]);
    }
  };

  const handleSaveLocation = async (loc: {
    city: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }) => {
    setIsSaving(true);
    try {
      await updateProfile({
        city: loc.city,
        state: loc.state || null,
        country: loc.country || "India",
        ...(loc.latitude ? { latitude: loc.latitude } : {}),
        ...(loc.longitude ? { longitude: loc.longitude } : {}),
      });
      setUploadToast("Location updated! 📍");
      setTimeout(() => setUploadToast(null), 3000);
      setActiveQuickEdit(null);
    } catch (err: any) {
      alert(err.message || "Failed to update location");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveQuickEdit = async () => {
    if (!activeQuickEdit) return;
    setIsSaving(true);
    try {
      const updates: Record<string, any> = {};
      if (activeQuickEdit === "LIVING_IN") updates.city = quickInputVal.trim();
      if (activeQuickEdit === "HEIGHT") updates.height = quickInputVal ? parseInt(quickInputVal, 10) : null;
      if (activeQuickEdit === "JOB") updates.profession = quickInputVal.trim() || null;
      if (activeQuickEdit === "EDUCATION") updates.education = quickInputVal.trim() || null;
      if (activeQuickEdit === "ABOUT_ME") updates.bio = quickInputVal.trim() || null;
      if (activeQuickEdit === "MOOD") {
        updates.promptQuestion = "My Mood";
        updates.promptAnswer = quickInputVal.trim();
      }
      if (activeQuickEdit === "INTERESTS") {
        updates.interestIds = selectedInterestIds;
      }
      if (activeQuickEdit === "MUSIC") {
        updates.anthemTitle = selectedMusicList.join(", ");
        updates.anthemArtist = "Music";
      }

      await updateProfile(updates);
      setUploadToast(
        activeQuickEdit === "ABOUT_ME"
          ? "About Me saved! ✨"
          : activeQuickEdit === "MOOD"
          ? "Mood updated! ✨"
          : activeQuickEdit === "INTERESTS"
          ? "Interests updated! ✨"
          : activeQuickEdit === "MUSIC"
          ? "Music updated! ✨"
          : "Saved successfully!"
      );
      setTimeout(() => setUploadToast(null), 3000);
      setActiveQuickEdit(null);
    } catch (err: any) {
      alert(err.message || "Failed to update detail");
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-[#0c0c10] flex items-center justify-center text-white">
        <div className="w-8 h-8 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-[#0c0c10] flex flex-col items-center justify-center p-6 text-white text-center">
        <h2 className="text-xl font-bold mb-2">Sign in to view Profile</h2>
        <p className="text-xs text-zinc-400 mb-4">Please log in to manage your TMD profile and preferences.</p>
        <Link href="/" className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-black text-xs">
          Go to Login
        </Link>
      </div>
    );
  }

  const photos = profile.photos || [];
  const primaryPhoto = photos.find((p) => p.isPrimary) || photos[0];
  const photoSlots = Array.from({ length: 6 }, (_, i) => photos[i] || null);

  // Convert current user's profile to CandidateCard format for the live preview sheet
  const userCandidateView: DiscoveryCandidate = {
    userId: user.id,
    name: profile.name,
    age: profile.age,
    gender: profile.gender,
    interestedIn: profile.interestedIn,
    city: profile.city,
    bio: profile.bio,
    profession: profile.profession,
    education: profile.education,
    height: profile.height,
    relationshipIntention: profile.relationshipIntention,
    isVerified: user.isVerified,
    photos: photos.map((p) => ({
      id: p.id,
      url: p.url,
      isPrimary: p.isPrimary,
      order: p.order,
    })),
    interests: profile.interests.map((pi) => pi.interest),
    promptQuestion: profile.promptQuestion || "My Mood",
    promptAnswer: profile.promptAnswer || "Looking for coffee & good conversations ☕",
    anthemTitle: profile.anthemTitle || "Bollywood, Lo-Fi, Indie",
    anthemArtist: "Music",
    anthemCoverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200",
    voicePromptUrl: profile.voicePromptUrl,
    voicePromptDuration: profile.voicePromptDuration,
  };

  const handleSaveVoiceNote = async (url: string, durationSec: number) => {
    try {
      setIsSaving(true);
      await updateProfile({
        voicePromptUrl: url,
        voicePromptDuration: durationSec,
      });
      setIsVoiceModalOpen(false);
      setUploadToast("Voice note saved successfully! 🎙️");
      setTimeout(() => setUploadToast(null), 3500);
    } catch (e: any) {
      alert(e.message || "Failed to update voice note");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteVoiceNote = async () => {
    if (!entitlements?.isPaid && !entitlements?.isPro) {
      alert("Deleting or replacing voice note is exclusive to Gold & PRO members.");
      return;
    }
    if (!confirm("Are you sure you want to remove your voice note?")) return;
    try {
      setIsSaving(true);
      await updateProfile({
        voicePromptUrl: null,
        voicePromptDuration: null,
      });
      setIsVoiceModalOpen(false);
      setUploadToast("Voice note removed.");
      setTimeout(() => setUploadToast(null), 3500);
    } catch (e: any) {
      alert(e.message || "Failed to remove voice note");
    } finally {
      setIsSaving(false);
    }
  };

  // Completion calculation
  let completedFields = 0;
  if (photos.length >= 2) completedFields += 2;
  if (photos.length >= 6) completedFields += 1;
  if (profile.bio) completedFields += 2;
  if (profile.profession) completedFields += 1;
  if (profile.education) completedFields += 1;
  if (profile.height) completedFields += 1;
  if (profile.promptAnswer) completedFields += 1;
  if (profile.anthemTitle) completedFields += 1;
  const completionPercentage = Math.min(100, Math.round((completedFields / 10) * 100));

  // Circular progress math (circumference = 2 * PI * 52 = ~326.7)
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeOffset = ringCircumference - (ringCircumference * completionPercentage) / 100;

  return (
    <div className="min-h-screen bg-[#08080b] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md bg-[#0c0c10] text-white rounded-3xl border border-white/[0.08] shadow-2xl pb-28 relative overflow-x-hidden box-border select-none">
        {/* Hidden Gallery Input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Toast Notification */}
      {uploadToast && (
        <div className="fixed top-5 inset-x-4 z-50 max-w-sm mx-auto p-3 rounded-xl bg-zinc-900 border border-amber-400/40 text-center text-xs font-semibold text-amber-300 shadow-2xl animate-in fade-in">
          {uploadToast}
        </div>
      )}

      {/* ================= 1. BUMBLE-STYLE TOP BAR ================= */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <Link
          href="/settings/verification"
          className="w-10 h-10 rounded-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white transition shadow-sm"
          title="Safety & Verification"
        >
          <ShieldCheck className="w-5 h-5 text-amber-400" />
        </Link>

        <span className="text-xs font-black tracking-widest text-zinc-400 uppercase">
          Profile
        </span>

        <button
          type="button"
          onClick={() => setIsSettingsDrawerOpen(true)}
          className="w-10 h-10 rounded-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white transition shadow-sm"
          title="Account Settings"
        >
          <SettingsIcon className="w-5 h-5" />
        </button>
      </div>

      {/* ================= 2. BUMBLE-STYLE CENTERED AVATAR & RING ================= */}
      <div className="pt-3 pb-5 flex flex-col items-center justify-center text-center px-4">
        {/* Avatar with Circular Completion Ring */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Circular SVG Ring */}
          <svg className="w-32 h-32 transform -rotate-90 pointer-events-none" viewBox="0 0 120 120">
            {/* Background ring track */}
            <circle
              cx="60"
              cy="60"
              r={ringRadius}
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="5"
              fill="transparent"
            />
            {/* Animated Bumble Gold progress ring */}
            <circle
              cx="60"
              cy="60"
              r={ringRadius}
              stroke="#FFC629"
              strokeWidth="5"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeOffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
          </svg>

          {/* Centered Circular Photo */}
          <div className="absolute inset-2.5 rounded-full overflow-hidden bg-zinc-900 border-2 border-zinc-950 shadow-2xl">
            {primaryPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryPhoto.url}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-500">
                <User className="w-10 h-10" />
              </div>
            )}
          </div>

          {/* Bottom-right Bumble Gold Camera Upload Button */}
          <button
            type="button"
            onClick={handleDirectUploadClick}
            disabled={isUploadingPhoto}
            className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-[#FFC629] text-black hover:bg-[#ffcf4b] flex items-center justify-center shadow-lg active:scale-90 transition border-2 border-[#0c0c10]"
            title="Upload photo"
          >
            {isUploadingPhoto ? (
              <div className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
            ) : (
              <Camera className="w-4 h-4 fill-current stroke-[2.5]" />
            )}
          </button>
        </div>

        {/* User Name & Age with Gold Verified Checkmark */}
        <div className="mt-3 flex items-center gap-1.5 justify-center">
          <h1 className="text-2xl font-black text-white tracking-tight">
            {profile.name}{profile.age ? `, ${profile.age}` : ""}
          </h1>
          {user.isVerified ? (
            <span
              className="w-5 h-5 rounded-full bg-[#FFC629] text-black flex items-center justify-center text-[11px] font-black shadow-md shadow-amber-500/30"
              title="Verified Single"
            >
              ✓
            </span>
          ) : (
            <Link
              href="/settings/verification"
              className="w-5 h-5 rounded-full bg-zinc-800 text-amber-400 border border-amber-400/40 hover:border-amber-400 flex items-center justify-center text-[10px] font-bold"
              title="Get Verified"
            >
              ✓
            </Link>
          )}
        </div>

        {/* Gender & Interested In Badges */}
        <div className="mt-1 flex items-center justify-center gap-2 text-xs font-semibold text-zinc-400">
          <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1">
            <span className="text-amber-400 font-bold">
              {["female", "woman", "girl"].includes((profile.gender || "").toLowerCase()) ? "♀" : "♂"}
            </span>
            <span>{profile.gender || "Gender not set"}</span>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1">
            <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
            <span>Seeking: {profile.interestedIn || "Everyone"}</span>
          </span>
        </div>

        {/* Bumble Pill Action Buttons: Complete Profile & Preview */}
        <div className="mt-4 flex items-center gap-2.5">
          <Link
            href="/settings/edit-profile"
            className="py-2.5 px-6 rounded-full bg-[#FFC629] hover:bg-[#ffcf4b] text-black text-xs font-black tracking-wide shadow-md shadow-amber-500/20 active:scale-95 transition flex items-center gap-1.5"
          >
            <span>Complete profile</span>
            <span className="text-[11px] font-black opacity-80">({completionPercentage}%)</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="py-2.5 px-5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-white text-xs font-bold active:scale-95 transition flex items-center gap-1.5 shadow-sm"
          >
            <Eye className="w-3.5 h-3.5 text-zinc-300" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* ================= 3. PROFILE CONTENT ================= */}
      <div className="px-5 space-y-4">
        {/* Voice Note Missing Incomplete Notification Banner */}
        {!profile.voicePromptUrl && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-300">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4 animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">Voice Note Incomplete</p>
                <p className="text-[11px] text-zinc-400 truncate">Aapne voice note complete nahi kiya — Tap to record</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsVoiceModalOpen(true)}
              className="py-1.5 px-3 rounded-full bg-gradient-to-r from-amber-400 to-[#FFC629] text-black text-xs font-black shrink-0 hover:brightness-105 active:scale-95 transition shadow-sm cursor-pointer"
            >
              + Record
            </button>
          </div>
        )}

        {/* ================= MY BASICS ================= */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-400">My Basics</span>
            <Link
              href="/settings/edit-profile"
              className="text-xs font-bold text-[#FFC629] hover:underline"
            >
              Edit all
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-300">
            <button
              type="button"
              onClick={() => openQuickEdit("LIVING_IN")}
              className="px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-400/40 whitespace-nowrap flex items-center gap-1.5 transition active:scale-95"
            >
              <span>🏠 Living in</span>
              <span className="text-amber-400 truncate max-w-[140px]">
                {profile.city
                  ? `${profile.city}${profile.country && profile.country !== "India" ? `, ${profile.country}` : ""}`
                  : "+ Add"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openQuickEdit("HEIGHT")}
              className="px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-400/40 whitespace-nowrap flex items-center gap-1.5 transition active:scale-95"
            >
              <span>📏 Height</span>
              <span className="text-amber-400">{profile.height ? `${profile.height} cm` : "+ Add"}</span>
            </button>

            <button
              type="button"
              onClick={() => openQuickEdit("JOB")}
              className="px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-400/40 whitespace-nowrap flex items-center gap-1.5 transition active:scale-95"
            >
              <span>💼 Work</span>
              <span className="text-amber-400">{profile.profession || "+ Add"}</span>
            </button>

            <button
              type="button"
              onClick={() => openQuickEdit("EDUCATION")}
              className="px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-400/40 whitespace-nowrap flex items-center gap-1.5 transition active:scale-95"
            >
              <span>🎓 Education</span>
              <span className="text-amber-400">{profile.education || "+ Add"}</span>
            </button>
          </div>
        </div>

        {/* ================= 4. MY PHOTOS (6 SLOTS) ================= */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">My Photos</h3>
              <span className="text-xs font-bold text-amber-400">
                {photos.length}/6
              </span>
            </div>
            <Link
              href="/settings/photos"
              className="py-1 px-3.5 rounded-full bg-zinc-900 border border-zinc-700 hover:border-amber-400 text-[#FFC629] text-xs font-bold transition active:scale-95"
            >
              Manage
            </Link>
          </div>

          {/* 6 Photo Slots Grid */}
          <div className="grid grid-cols-6 gap-2">
            {photoSlots.map((photo, idx) => (
              <div
                key={idx}
                onClick={photo ? () => router.push("/settings/photos") : handleDirectUploadClick}
                className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#16161c] border border-zinc-800 hover:border-amber-400/50 transition cursor-pointer flex items-center justify-center group"
              >
                {photo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500";
                      }}
                    />
                    {photo.isPrimary && (
                      <span className="absolute bottom-1 left-1 px-1 rounded bg-[#FFC629] text-[9px] font-black text-black">
                        ★
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-zinc-500 group-hover:text-amber-400 transition">
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ================= 4.5 VOICE NOTE BIO (AUDIO INTRO) ================= */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-amber-400" />
              <h3 className="font-extrabold text-sm text-white">Voice Note Bio</h3>
            </div>
            {profile.voicePromptUrl ? (
              <button
                type="button"
                onClick={() => setIsVoiceModalOpen(true)}
                className="py-1 px-3 rounded-full bg-zinc-900 border border-zinc-700 hover:border-amber-400 text-amber-400 text-xs font-bold transition active:scale-95 flex items-center gap-1 cursor-pointer"
              >
                <Edit2 className="w-3 h-3" />
                <span>Replace</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsVoiceModalOpen(true)}
                className="py-1 px-3.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#FFC629] text-black text-xs font-black transition active:scale-95 shadow-sm cursor-pointer"
              >
                + Record
              </button>
            )}
          </div>

          {profile.voicePromptUrl ? (
            <div className="p-3.5 rounded-2xl bg-[#14141a] border border-zinc-800 hover:border-amber-400/40 transition">
              <VoiceNotePlayer
                url={profile.voicePromptUrl}
                durationSeconds={profile.voicePromptDuration}
                candidateName={profile.name}
              />
            </div>
          ) : (
            <div
              onClick={() => setIsVoiceModalOpen(true)}
              className="p-4 rounded-2xl bg-[#14141a] border border-dashed border-zinc-800 hover:border-amber-400/50 transition cursor-pointer flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-full bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition">
                <Mic className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white group-hover:text-amber-400 transition">Record Your Voice Note</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">Let people hear your voice when swiping on you</p>
              </div>
            </div>
          )}
        </div>

        {/* ================= MID-SECTION: DATING LOCATION & DISCOVERY RANGE ================= */}
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#FFC629]" />
                <span>Dating Location & Range</span>
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                Matches Booster
              </span>
            </div>
            <button
              type="button"
              onClick={() => openQuickEdit("LIVING_IN")}
              className="text-xs font-bold text-[#FFC629] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Change City 📍
            </button>
          </div>

          {/* Big Featured Location Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#181822] via-[#14141b] to-[#101015] border border-amber-500/25 p-4 space-y-3 shadow-xl hover:border-amber-400/40 transition">
            {/* Top Row: Current City & Status */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500/20 via-yellow-500/15 to-transparent border border-amber-400/30 flex items-center justify-center shrink-0 shadow-inner">
                  <Compass className="w-6 h-6 text-[#FFC629]" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-400/90 block">
                    Current Active City
                  </span>
                  <h4 className="text-lg font-black text-white tracking-tight flex items-center gap-1.5">
                    <span>{profile.city || "Set Your City"}</span>
                    {profile.state && (
                      <span className="text-xs font-semibold text-zinc-400">({profile.state})</span>
                    )}
                  </h4>
                  <p className="text-[11px] text-zinc-400 font-medium">
                    {profile.country || "India"} • Active Matching Zone
                  </p>
                </div>
              </div>

              {/* Status Pill */}
              <div className="shrink-0 text-right">
                {entitlements?.isPro || entitlements?.planCode === "TIER_149" ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-300 border border-amber-400/40 shadow-sm">
                    ⚡ Unlimited Passport™
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                    📍 {entitlements?.locationChangesRemaining ?? 3} Free Left
                  </span>
                )}
              </div>
            </div>

            {/* Explanation / Range Boost note */}
            <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-[11px] text-zinc-300 leading-relaxed flex items-start gap-2.5">
              <span className="text-base shrink-0">🎯</span>
              <p>
                Agar aapke shehar me matches khatam ho gaye hain, toh yahan se location change karke naye verified singles unlock karein aur zyada matches paayein!
              </p>
            </div>

            {/* Quick Hubs 1-Tap Switch */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-zinc-400 flex items-center gap-1">
                <span>🔥</span> Popular Cities (1-Tap Switch):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { city: "Indore", state: "Madhya Pradesh" },
                  { city: "Bhopal", state: "Madhya Pradesh" },
                  { city: "Delhi", state: "Delhi" },
                  { city: "Mumbai", state: "Maharashtra" },
                  { city: "Pune", state: "Maharashtra" },
                  { city: "Bangalore", state: "Karnataka" },
                ].map((item) => (
                  <button
                    key={item.city}
                    type="button"
                    disabled={isSaving || profile.city?.toLowerCase() === item.city.toLowerCase()}
                    onClick={() => handleSaveLocation({ city: item.city, state: item.state, country: "India" })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer ${
                      profile.city?.toLowerCase() === item.city.toLowerCase()
                        ? "bg-[#FFC629] text-black shadow-md shadow-amber-500/20 cursor-default"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-amber-400/40 hover:text-white"
                    }`}
                  >
                    📍 {item.city}
                  </button>
                ))}
              </div>
            </div>

            {/* Big Action Button */}
            <button
              type="button"
              onClick={() => openQuickEdit("LIVING_IN")}
              disabled={isSaving}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-xs tracking-wide shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-98 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-black" />
              <span>{isSaving ? "Saving Location..." : "Change Location / Explore Any City"}</span>
            </button>
          </div>
        </div>

        {/* ================= 6. ABOUT ME & MY MOOD ================= */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-white">Profile Prompts</h3>
            <span className="text-xs font-bold text-zinc-400">Stand out</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Card 1: About me */}
            <div
              onClick={() => openQuickEdit("ABOUT_ME")}
              className="relative p-4 rounded-2xl bg-[#14141a] border border-zinc-800 hover:border-amber-400/40 transition cursor-pointer space-y-2 flex flex-col justify-between min-h-[112px] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-serif text-[#FFC629]">❝</span>
                <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center">
                  <Edit2 className="w-3 h-3 text-amber-400" />
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-white">About me</h4>
                <p className="text-[11px] text-zinc-400 line-clamp-3">
                  {profile.bio || "Write something interesting about yourself..."}
                </p>
              </div>
            </div>

            {/* Card 2: My Mood (replacing generic Prompt) */}
            <div
              onClick={() => openQuickEdit("MOOD")}
              className="relative p-4 rounded-2xl bg-[#14141a] border border-zinc-800 hover:border-amber-400/40 transition cursor-pointer space-y-2 flex flex-col justify-between min-h-[112px] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-serif text-[#FFC629]">❝</span>
                <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center">
                  <Edit2 className="w-3 h-3 text-amber-400" />
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-white truncate">
                  My Mood
                </h4>
                <p className="text-[11px] text-zinc-400 line-clamp-3">
                  {profile.promptAnswer || "What's your mood today? Coffee, party, chill..."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ================= 6. INTERESTS & MUSIC ================= */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-3">
            {/* Interests Card */}
            <div
              onClick={() => openQuickEdit("INTERESTS")}
              className="relative p-4 rounded-2xl bg-[#14141a] border border-zinc-800 hover:border-amber-400/40 transition cursor-pointer flex flex-col justify-between min-h-[112px] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl">✨</span>
                <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center">
                  <Edit2 className="w-3 h-3 text-amber-400" />
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-white">Interests</h4>
                <p className="text-[11px] text-zinc-400 line-clamp-2">
                  {profile.interests?.length > 0
                    ? profile.interests.slice(0, 5).map((i) => i.interest.name).join(", ")
                    : "Choose up to 5 interests"}
                </p>
              </div>
            </div>

            {/* Music Card */}
            <div
              onClick={() => openQuickEdit("MUSIC")}
              className="relative p-4 rounded-2xl bg-[#14141a] border border-zinc-800 hover:border-amber-400/40 transition cursor-pointer flex flex-col justify-between min-h-[112px] active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl">🎵</span>
                <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center">
                  <Edit2 className="w-3 h-3 text-amber-400" />
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-white truncate">Music</h4>
                <p className="text-[11px] text-zinc-400 line-clamp-2">
                  {profile.anthemTitle || "Select your favorite music vibes"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= POPUP MODALS ================= */}

      {/* 1. ABOUT ME POPUP */}
      {activeQuickEdit === "ABOUT_ME" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white">About Me</h3>
                <p className="text-xs text-zinc-400">Tell matches what makes you unique</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuickEdit(null)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <textarea
                value={quickInputVal}
                onChange={(e) => setQuickInputVal(e.target.value.slice(0, 500))}
                placeholder="Write about yourself, your hobbies, what you love doing on weekends, or what kind of date you enjoy..."
                rows={5}
                className="w-full p-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-sm focus:outline-none focus:border-[#FFC629] resize-none leading-relaxed"
              />
              <div className="flex justify-end text-[11px] text-zinc-500 font-mono">
                {quickInputVal.length}/500
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveQuickEdit}
              disabled={isSaving}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-sm transition hover:brightness-105 active:scale-95 shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Confirm & Save"}
            </button>
          </div>
        </div>
      )}

      {/* 2. MY MOOD POPUP */}
      {activeQuickEdit === "MOOD" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 text-white space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white">What&apos;s your Mood?</h3>
                <p className="text-xs text-zinc-400">Let matches know what date or vibe you&apos;re in for</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuickEdit(null)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick One-Tap Mood Chips */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                Tap to pick a mood:
              </span>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                {POPULAR_MOODS.map((mood) => {
                  const isSelected = quickInputVal.trim() === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setQuickInputVal(mood)}
                      className={`text-xs px-3 py-1.5 rounded-full transition active:scale-95 text-left border ${
                        isSelected
                          ? "bg-[#FFC629] text-black font-extrabold border-[#FFC629] shadow-md shadow-amber-500/20"
                          : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      {mood}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Input */}
            <div className="space-y-1 pt-1">
              <label className="text-[11px] font-bold text-zinc-400 block">
                Or write your own mood:
              </label>
              <textarea
                value={quickInputVal}
                onChange={(e) => setQuickInputVal(e.target.value.slice(0, 150))}
                placeholder="e.g. Free this Sunday for coffee, sushi & walks..."
                rows={2}
                className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-sm focus:outline-none focus:border-[#FFC629] resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveQuickEdit}
              disabled={isSaving || !quickInputVal.trim()}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-sm transition hover:brightness-105 active:scale-95 shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Confirm Mood"}
            </button>
          </div>
        </div>
      )}

      {/* 3. INTERESTS POPUP (FULL SCREEN TAGS CLOUD + CONFIRM) */}
      {activeQuickEdit === "INTERESTS" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 pb-5 text-white flex flex-col max-h-[80vh] h-[520px] shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 shrink-0">
              <div>
                <h3 className="font-bold text-base text-white">Select Interests</h3>
                <p className="text-xs text-zinc-400">
                  Pick up to 5 passions ({selectedInterestIds.length}/5 selected)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuickEdit(null)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Tags Area */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 scrollbar-thin">
              <div className="flex flex-wrap gap-2">
                {availableInterests.map((item) => {
                  const isSelected = selectedInterestIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      className={`px-3.5 py-2 rounded-full text-xs transition active:scale-95 flex items-center gap-1.5 border ${
                        isSelected
                          ? "bg-[#FFC629] text-black font-black border-[#FFC629] shadow-md shadow-amber-500/25"
                          : "bg-zinc-900 text-zinc-200 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      {item.icon && <span>{item.icon}</span>}
                      <span>{item.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticky Bottom Confirm Button */}
            <div className="pt-3 pb-1 border-t border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={handleSaveQuickEdit}
                disabled={isSaving || selectedInterestIds.length === 0}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-sm transition hover:brightness-105 active:scale-95 shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : `Confirm (${selectedInterestIds.length}/5)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MUSIC POPUP (FULL SCREEN TAGS CLOUD + CONFIRM) */}
      {activeQuickEdit === "MUSIC" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 pb-5 text-white flex flex-col max-h-[80vh] h-[520px] shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 shrink-0">
              <div>
                <h3 className="font-bold text-base text-white">Select Music</h3>
                <p className="text-xs text-zinc-400">
                  Pick up to 5 music styles ({selectedMusicList.length}/5 selected)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuickEdit(null)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Tags Area */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 scrollbar-thin">
              <div className="flex flex-wrap gap-2">
                {POPULAR_MUSIC_TAGS.map((tag) => {
                  const isSelected = selectedMusicList.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleMusic(tag)}
                      className={`px-3.5 py-2 rounded-full text-xs transition active:scale-95 flex items-center gap-1.5 border ${
                        isSelected
                          ? "bg-[#FFC629] text-black font-black border-[#FFC629] shadow-md shadow-amber-500/25"
                          : "bg-zinc-900 text-zinc-200 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      <span>{tag}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticky Bottom Confirm Button */}
            <div className="pt-3 pb-1 border-t border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={handleSaveQuickEdit}
                disabled={isSaving || selectedMusicList.length === 0}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-sm transition hover:brightness-105 active:scale-95 shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : `Confirm (${selectedMusicList.length}/5)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. LOCATION PICKER MODAL (WORLDWIDE Country -> State -> City Dropdowns) */}
      <LocationPickerModal
        isOpen={activeQuickEdit === "LIVING_IN"}
        onClose={() => setActiveQuickEdit(null)}
        currentCity={profile?.city}
        currentState={profile?.state}
        currentCountry={profile?.country}
        onSave={handleSaveLocation}
        isSaving={isSaving}
      />

      {/* 6. GENERIC QUICK EDIT FOR BASICS (Height, Work, Education) */}
      {(activeQuickEdit === "HEIGHT" ||
        activeQuickEdit === "JOB" ||
        activeQuickEdit === "EDUCATION") && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-sm text-white">
                {activeQuickEdit === "HEIGHT" && "Edit Height (cm)"}
                {activeQuickEdit === "JOB" && "Edit Profession / Work"}
                {activeQuickEdit === "EDUCATION" && "Edit Education"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveQuickEdit(null)}
                className="w-7 h-7 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeQuickEdit === "EDUCATION" ? (
              <select
                value={quickInputVal}
                onChange={(e) => setQuickInputVal(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-sm focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer"
              >
                <option value="" disabled className="bg-zinc-900 text-zinc-500">
                  Select education level
                </option>
                <option value="Bachelors / Graduate" className="bg-zinc-900 text-white">
                  Bachelors / Graduate
                </option>
                <option value="Masters / Post Graduate" className="bg-zinc-900 text-white">
                  Masters / Post Graduate
                </option>
                <option value="12+ / High School" className="bg-zinc-900 text-white">
                  12+ / High School
                </option>
                <option value="Diploma" className="bg-zinc-900 text-white">
                  Diploma
                </option>
                <option value="Doctorate / Ph.D." className="bg-zinc-900 text-white">
                  Doctorate / Ph.D.
                </option>
                <option value="Professional (CA, MBBS, LLB, etc.)" className="bg-zinc-900 text-white">
                  Professional (CA, MBBS, LLB, etc.)
                </option>
                <option value="Trade / Vocational" className="bg-zinc-900 text-white">
                  Trade / Vocational
                </option>
                <option value="Other" className="bg-zinc-900 text-white">
                  Other
                </option>
              </select>
            ) : (
              <input
                type={activeQuickEdit === "HEIGHT" ? "number" : "text"}
                value={quickInputVal}
                onChange={(e) => setQuickInputVal(e.target.value)}
                placeholder="Enter value..."
                className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-sm focus:outline-none focus:border-[#FFC629]"
              />
            )}

            <button
              type="button"
              onClick={handleSaveQuickEdit}
              disabled={isSaving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-xs transition hover:brightness-105 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Confirm & Save"}
            </button>
          </div>
        </div>
      )}

      {/* ================= FULL ACCOUNT SETTINGS DRAWER ================= */}
      {isSettingsDrawerOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 text-white space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-base text-white">Account Settings</h3>
              <button
                type="button"
                onClick={() => setIsSettingsDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <Link
                href="/settings/edit-profile"
                className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition"
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-amber-400" />
                  <span>Full Profile Editor</span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/settings/photos"
                className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition"
              >
                <div className="flex items-center gap-3">
                  <Camera className="w-4 h-4 text-amber-400" />
                  <span>Manage 6 Photos</span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/settings/verification"
                className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Face Verification & Verified Badge</span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/plan"
                className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Membership Plans ({entitlements?.planName || "Free"})</span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </Link>

              {/* Read Receipts Setting (Pro Exclusive) */}
              <div className="p-3.5 rounded-xl bg-zinc-900 flex items-center justify-between text-xs font-semibold text-white">
                <div className="flex items-center gap-3">
                  <CheckCheck className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span>Read Receipts</span>
                      <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 text-[9px] font-black uppercase">
                        PRO
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-normal block">
                      {readReceipts
                        ? "Matches see green ticks when you read"
                        : "Hidden: matches only see delivered grey ticks"}
                    </span>
                  </div>
                </div>
                {entitlements?.isPro ? (
                  <button
                    type="button"
                    onClick={handleToggleReadReceipts}
                    disabled={isTogglingReadReceipts}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      readReceipts ? "bg-emerald-600" : "bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        readReceipts ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                ) : (
                  <Link
                    href="/plan"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/25 text-[11px] font-black hover:bg-amber-500/20 transition"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Unlock PRO</span>
                  </Link>
                )}
              </div>

              {/* DPDP Data Rights: Download My Data */}
              <a
                href="/api/user/export"
                download
                className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white transition"
              >
                <div className="flex items-center gap-3">
                  <Download className="w-4 h-4 text-[#FFC629]" />
                  <div>
                    <span className="block">Download My Data (DPDP)</span>
                    <span className="text-[10px] text-zinc-400 font-normal block">
                      Export profile, matches, tickets &amp; payments
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </a>

              {/* Legal & Compliance Links (IT Rules / DPDP / Play Store Compliance) */}
              <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block px-1">
                  Legal, Safety &amp; Compliance
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <Link
                    href="/terms"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Terms of Service</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/privacy"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Privacy Policy</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/child-safety"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Child Safety (CSAE)</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/community-guidelines"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Guidelines</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/safety"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Safety Tips</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/refund"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Refund Policy</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/cookies"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Cookie Policy</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                  <Link
                    href="/contact"
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition flex items-center justify-between"
                  >
                    <span>Grievance Desk</span>
                    <span className="text-zinc-500">→</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700 font-bold text-xs flex items-center justify-center gap-2 border border-zinc-700 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>

              <Link
                href="/delete-account"
                className="w-full py-3 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold text-xs flex items-center justify-center gap-2 border border-red-500/25 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Account Permanently</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================= VOICE NOTE MODAL ================= */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm bg-[#121217] border border-zinc-800 rounded-3xl p-5 text-white flex flex-col shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center">
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Voice Note Bio</h3>
                  <p className="text-[11px] text-zinc-400">Audio profile intro</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVoiceModalOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <VoiceNoteRecorder
              initialUrl={profile.voicePromptUrl}
              initialDuration={profile.voicePromptDuration}
              isOnboarding={false}
              canReplace={canReplaceVoice}
              onSave={handleSaveVoiceNote}
              onDelete={profile.voicePromptUrl ? handleDeleteVoiceNote : undefined}
            />
          </div>
        </div>
      )}

      {/* ================= LIVE PROFILE PREVIEW SHEET ================= */}
      <ProfileDetailSheet
        candidate={userCandidateView}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onLike={() => setIsPreviewOpen(false)}
        onPass={() => setIsPreviewOpen(false)}
        isOwnProfile={true}
        onRecordVoice={() => {
          setIsPreviewOpen(false);
          setIsVoiceModalOpen(true);
        }}
      />

      <BottomNav />
      </div>
    </div>
  );
}
