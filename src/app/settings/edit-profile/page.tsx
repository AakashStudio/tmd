"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { Badge } from "@/components/ui/Badge";
import { LocationPickerModal } from "@/components/profile/LocationPickerModal";
import { VoiceNotePlayer } from "@/components/profile/VoiceNotePlayer";
import { VoiceNoteRecorder } from "@/components/profile/VoiceNoteRecorder";
import {
  ArrowLeft,
  Lock,
  AlertCircle,
  CheckCircle,
  MapPin,
  Sparkles,
  ChevronDown,
  Loader2,
  Calendar,
  Briefcase,
  GraduationCap,
  Ruler,
  Heart,
  FileText,
  Mic,
  X,
  Edit2,
} from "lucide-react";

export default function EditProfilePage() {
  const router = useRouter();
  const { profile, entitlements, updateProfile, isLoading } = useProfile();

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [countryName, setCountryName] = useState("India");
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState("Male");
  const [interestedIn, setInterestedIn] = useState("Female");
  const [profession, setProfession] = useState("");
  const [education, setEducation] = useState("");
  const [height, setHeight] = useState("");
  const [relationshipIntention, setRelationshipIntention] = useState("LONG_TERM");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  const canReplaceVoice = true;

  const handleSaveVoiceNote = async (url: string, durationSec: number) => {
    try {
      await updateProfile({
        voicePromptUrl: url,
        voicePromptDuration: durationSec,
      });
      setIsVoiceModalOpen(false);
      setSuccess("Voice note saved successfully! 🎙️");
    } catch (e: any) {
      setError(e.message || "Failed to update voice note");
    }
  };

  const handleDeleteVoiceNote = async () => {
    if (!entitlements?.isPaid && !entitlements?.isPro) {
      alert("Deleting or replacing voice note is exclusive to Gold & PRO members.");
      return;
    }
    if (!confirm("Are you sure you want to remove your voice note?")) return;
    try {
      await updateProfile({
        voicePromptUrl: null,
        voicePromptDuration: null,
      });
      setIsVoiceModalOpen(false);
      setSuccess("Voice note removed.");
    } catch (e: any) {
      setError(e.message || "Failed to remove voice note");
    }
  };

  useEffect(() => {
    if (profile) {
      setName(profile.name || "");
      setCity(profile.city || "");
      setStateName(profile.state || "");
      setCountryName(profile.country || "India");
      setLatitude(profile.latitude ?? null);
      setLongitude(profile.longitude ?? null);
      setBio(profile.bio || "");
      setProfession(profile.profession || "");
      setEducation(profile.education || "");
      setHeight(profile.height ? String(profile.height) : "");
      setGender(profile.gender || "Male");
      setInterestedIn(profile.interestedIn || "Female");
      setRelationshipIntention(profile.relationshipIntention || "LONG_TERM");
    }
  }, [profile]);

  const handleDetectGps = () => {
    if (!entitlements?.canSelectCity) {
      alert("Free location changes exhausted. Upgrade to TMD Gold or VIP PRO for unlimited changes.");
      return;
    }
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      setIsDetectingGps(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setLatitude(lat);
          setLongitude(lng);
          try {
            const res = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
            );
            if (res.ok) {
              const data = await res.json();
              const detectedCity = data.city || data.locality || data.principalSubdivision;
              if (detectedCity) {
                setCity(detectedCity);
              }
              if (data.principalSubdivision) {
                setStateName(data.principalSubdivision);
              }
              if (data.countryName) {
                setCountryName(data.countryName);
              }
            }
          } catch (e) {
            console.warn(e);
          } finally {
            setIsDetectingGps(false);
          }
        },
        (err) => {
          setIsDetectingGps(false);
          alert("Could not detect location. Please grant browser location permission.");
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      const updates: Record<string, any> = {
        city: city.trim(),
        state: stateName.trim() || null,
        country: countryName.trim() || "India",
        gender,
        interestedIn,
        bio: bio.trim() || null,
        profession: profession.trim() || null,
        education: education.trim() || null,
        height: height ? parseInt(height, 10) : null,
        relationshipIntention,
      };

      if (latitude !== null) updates.latitude = latitude;
      if (longitude !== null) updates.longitude = longitude;

      // Only include name if user is Pro and changed it
      if (entitlements?.canChangeName && name !== profile?.name) {
        updates.name = name.trim();
      }

      await updateProfile(updates);
      setSuccess("Profile details saved successfully! ✨");
      setTimeout(() => setSuccess(null), 3500);
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#121110] flex items-center justify-center text-[#F5F4F2]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
          <p className="text-xs text-[#A8A39B] font-medium">Loading profile editor...</p>
        </div>
      </div>
    );
  }

  const canEditName = entitlements?.canChangeName ?? false;
  const remainingChanges = typeof entitlements?.locationChangesRemaining === "number"
    ? entitlements.locationChangesRemaining
    : entitlements?.canSelectCity
    ? 3
    : 0;

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-xl p-5 sm:p-6 pb-24 relative box-border overflow-hidden">
        {/* Top Header with Back Button */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#2e2c28]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-lg bg-[#22201d] border border-[#35322d] hover:border-[#FFC629]/50 flex items-center justify-center text-[#FFC629] transition active:scale-95 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFC629]" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#F5F4F2] tracking-tight flex items-center gap-2">
                <span>Edit Profile</span>
                <Sparkles className="w-3.5 h-3.5 text-[#FFC629]" />
              </h1>
              <p className="text-[11px] text-[#A8A39B]">Manage your bio, location & details</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-[#FFC629] text-[10px] font-bold uppercase tracking-wider">
            Redwood Gold
          </span>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium flex items-center gap-2.5 animate-in fade-in">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Full Name */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider">
                Full Name
              </label>
              {!canEditName && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[#FFC629] text-[10px] font-semibold flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> Locked (PRO only)
                </span>
              )}
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!canEditName}
              placeholder="Your full name"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-sm focus:outline-none focus:border-[#FFC629] disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <p className="text-[11px] text-[#959088]">
              {!canEditName
                ? "Name change is exclusive to the ₹99 VIP PRO plan."
                : "PRO plan allows custom name editing."}
            </p>
          </div>

          {/* 2. Date of Birth & Age (Source of Truth) */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Date of Birth & Age</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[#FFC629] text-[10px] font-bold">
                Source of Truth
              </span>
            </div>
            <p className="text-sm font-bold text-[#F5F4F2]">
              {profile?.dob ? new Date(profile.dob).toLocaleDateString() : "—"}{" "}
              <span className="text-xs font-normal text-[#A8A39B]">({profile?.age} years old)</span>
            </p>
            <p className="text-[11px] text-[#959088] leading-relaxed">
              Age and DOB cannot be directly changed. ₹99 PRO users can{" "}
              <Link href="/settings/verification#dob" className="text-[#FFC629] hover:underline font-semibold">
                correct your DOB
              </Link>{" "}
              with administrative verification.
            </p>
          </div>

          {/* 2.5 Gender & Interested In Preferences */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Gender & Matching Preference</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[#FFC629] text-[10px] font-semibold">
                Discovery Filter
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#A8A39B] block mb-1">
                  My Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs focus:outline-none focus:border-[#FFC629] cursor-pointer"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#A8A39B] block mb-1">
                  Interested In
                </label>
                <select
                  value={interestedIn}
                  onChange={(e) => setInterestedIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs focus:outline-none focus:border-[#FFC629] cursor-pointer"
                >
                  <option value="Female">Girls / Women</option>
                  <option value="Male">Boys / Men</option>
                  <option value="Everyone">Everyone</option>
                </select>
              </div>
            </div>
            <p className="text-[10px] text-[#959088]">
              Your feed will only show profiles that match your selected preferences.
            </p>
          </div>

          {/* 3. Location (Country -> State -> City Dropdown) */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Current Location</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={!entitlements?.canSelectCity || isDetectingGps}
                  className="text-[11px] font-semibold text-[#FFC629] flex items-center gap-1 hover:underline disabled:opacity-40"
                >
                  <MapPin className="w-3 h-3 text-[#FFC629]" />
                  <span>{isDetectingGps ? "Detecting..." : "Detect GPS"}</span>
                </button>
                <span className="text-[10px] text-[#C9C6C1] font-semibold bg-[#191816] px-2 py-0.5 rounded-md border border-[#35322d]">
                  {remainingChanges === Infinity ? "Unlimited (PRO)" : `${remainingChanges}/3 left`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => entitlements?.canSelectCity && setIsLocationModalOpen(true)}
              disabled={!entitlements?.canSelectCity}
              className="w-full p-3.5 rounded-lg bg-[#141311] border border-[#35322d] hover:border-[#FFC629] text-left text-sm transition flex items-center justify-between group active:scale-[0.99] disabled:opacity-50"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base">📍</span>
                <span className="text-[#F5F4F2] font-semibold truncate">
                  {city
                    ? `${city}${stateName ? `, ${stateName}` : ""}${countryName ? `, ${countryName}` : ""}`
                    : "Select Country, State, City..."}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#FFC629] group-hover:underline shrink-0">
                Change Dropdown ▾
              </span>
            </button>

            {!entitlements?.canSelectCity ? (
              <p className="text-[11px] text-rose-400">
                Free location changes exhausted (3/3). Upgrade to TMD Plus or PRO for unlimited changes.
              </p>
            ) : remainingChanges !== Infinity ? (
              <p className="text-[11px] text-[#959088]">
                You have {remainingChanges} free lifetime location change{remainingChanges === 1 ? "" : "s"} remaining.
              </p>
            ) : null}

            {latitude && longitude && (
              <p className="text-[10px] text-emerald-400 flex items-center gap-1 pt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Location pinned: {latitude.toFixed(3)}°, {longitude.toFixed(3)}°
              </p>
            )}

            {/* Worldwide Location Dropdown Modal */}
            <LocationPickerModal
              isOpen={isLocationModalOpen}
              onClose={() => setIsLocationModalOpen(false)}
              currentCity={city}
              currentState={stateName}
              currentCountry={countryName}
              onSave={async (loc) => {
                setCity(loc.city);
                if (loc.state) setStateName(loc.state);
                if (loc.country) setCountryName(loc.country);
                if (loc.latitude) setLatitude(loc.latitude);
                if (loc.longitude) setLongitude(loc.longitude);
                setIsLocationModalOpen(false);
              }}
            />
          </div>

          {/* 4. Profession & Height */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-1.5">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-[#FFC629]" />
                <span>Work / Job</span>
              </label>
              <input
                type="text"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder="e.g. Architect"
                className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-semibold focus:outline-none focus:border-[#FFC629]"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-1.5">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1">
                <Ruler className="w-3 h-3 text-[#FFC629]" />
                <span>Height (cm)</span>
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="175"
                className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-semibold focus:outline-none focus:border-[#FFC629]"
              />
            </div>
          </div>

          {/* 5. Education */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-1.5">
            <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#FFC629]" />
              <span>Education</span>
            </label>
            <div className="relative">
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-sm font-medium focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer pr-10"
              >
                <option value="" disabled className="bg-[#191816] text-[#959088]">
                  Select education level
                </option>
                <option value="Bachelors / Graduate" className="bg-[#191816] text-[#F5F4F2]">
                  Bachelors / Graduate
                </option>
                <option value="Masters / Post Graduate" className="bg-[#191816] text-[#F5F4F2]">
                  Masters / Post Graduate
                </option>
                <option value="12+ / High School" className="bg-[#191816] text-[#F5F4F2]">
                  12+ / High School
                </option>
                <option value="Diploma" className="bg-[#191816] text-[#F5F4F2]">
                  Diploma
                </option>
                <option value="Doctorate / Ph.D." className="bg-[#191816] text-[#F5F4F2]">
                  Doctorate / Ph.D.
                </option>
                <option value="Professional (CA, MBBS, LLB, etc.)" className="bg-[#191816] text-[#F5F4F2]">
                  Professional (CA, MBBS, LLB, etc.)
                </option>
                <option value="Trade / Vocational" className="bg-[#191816] text-[#F5F4F2]">
                  Trade / Vocational
                </option>
                <option value="Other" className="bg-[#191816] text-[#F5F4F2]">
                  Other
                </option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#A8A39B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 6. Relationship Intention */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-1.5">
            <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#FFC629]" />
              <span>Relationship Intention</span>
            </label>
            <div className="relative">
              <select
                value={relationshipIntention}
                onChange={(e) => setRelationshipIntention(e.target.value)}
                className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-sm font-medium focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer pr-10"
              >
                <option value="LONG_TERM" className="bg-[#191816] text-[#F5F4F2]">Long-term relationship</option>
                <option value="SHORT_TERM_CASUAL" className="bg-[#191816] text-[#F5F4F2]">Short-term / casual</option>
                <option value="FRIENDSHIP" className="bg-[#191816] text-[#F5F4F2]">New friends</option>
                <option value="NOT_SURE_YET" className="bg-[#191816] text-[#F5F4F2]">Not sure yet</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#A8A39B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 7. Bio */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Bio / About Yourself</span>
              </label>
              <span className="text-[10px] text-[#959088] font-mono">
                {bio.length}/500
              </span>
            </div>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 500))}
              placeholder="Describe yourself, what makes you smile, your favorite weekend activities..."
              className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-sm focus:outline-none focus:border-[#FFC629] resize-none leading-relaxed"
            />
          </div>

          {/* 8. Voice Note Bio */}
          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>Voice Note Bio</span>
              </label>

              {profile?.voicePromptUrl ? (
                <button
                  type="button"
                  onClick={() => setIsVoiceModalOpen(true)}
                  className="py-1 px-3 rounded-lg bg-[#2a2723] border border-[#3a3630] hover:border-[#FFC629] text-[#FFC629] text-xs font-semibold transition active:scale-95 flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Replace</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsVoiceModalOpen(true)}
                  className="py-1 px-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] text-xs font-bold transition active:scale-95 shadow-sm cursor-pointer"
                >
                  + Record
                </button>
              )}
            </div>

            {profile?.voicePromptUrl ? (
              <VoiceNotePlayer
                url={profile.voicePromptUrl}
                durationSeconds={profile.voicePromptDuration}
                candidateName={profile.name}
              />
            ) : (
              <div
                onClick={() => setIsVoiceModalOpen(true)}
                className="p-3.5 rounded-lg bg-[#191816] border border-dashed border-[#3a3630] hover:border-[#FFC629]/60 transition cursor-pointer flex items-center gap-3 group"
              >
                <div className="w-9 h-9 rounded-lg bg-amber-400/15 text-[#FFC629] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#F5F4F2] group-hover:text-[#FFC629] transition">Record 30s Audio Intro</p>
                  <p className="text-[11px] text-[#A8A39B]">Matches can listen to your voice when swiping</p>
                </div>
              </div>
            )}
          </div>

          {/* Sticky/Prominent Save Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-sm tracking-wide shadow-sm transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#121110]" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <span>Save Profile Changes</span>
              )}
            </button>
          </div>
        </form>

        {/* ================= VOICE NOTE MODAL ================= */}
        {isVoiceModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
            <div className="w-full max-w-sm bg-[#191816] border border-[#2e2c28] rounded-2xl p-5 text-[#F5F4F2] flex flex-col shadow-2xl relative overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#2e2c28] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/15 text-[#FFC629] flex items-center justify-center">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#F5F4F2]">Voice Note Bio</h3>
                    <p className="text-[11px] text-[#A8A39B]">Audio profile intro</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVoiceModalOpen(false)}
                  className="w-8 h-8 rounded-lg bg-[#22201d] border border-[#35322d] text-[#A8A39B] hover:text-[#F5F4F2] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <VoiceNoteRecorder
                initialUrl={profile?.voicePromptUrl}
                initialDuration={profile?.voicePromptDuration}
                isOnboarding={false}
                canReplace={canReplaceVoice}
                onSave={handleSaveVoiceNote}
                onDelete={profile?.voicePromptUrl ? handleDeleteVoiceNote : undefined}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
