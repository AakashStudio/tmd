"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { LocationPickerModal } from "@/components/profile/LocationPickerModal";
import { VoiceNoteRecorder } from "@/components/profile/VoiceNoteRecorder";
import { calculateAge } from "@/lib/validation";
import { Camera, Image as ImageIcon, Plus, Trash2, Loader2, MapPin, ChevronDown, ChevronUp, ChevronLeft, Mic, AlertCircle } from "lucide-react";

interface OnboardingWizardProps {
  onCompleted: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ onCompleted }) => {
  const [step, setStep] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Location Permission Step 0 State
  const [showLocationInfo, setShowLocationInfo] = useState<boolean>(false);
  const [showLocationPopup, setShowLocationPopup] = useState<boolean>(false);
  const [locationPermission, setLocationPermission] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [dobString, setDobString] = useState("2000-01-01");
  const [is18PlusConfirmed, setIs18PlusConfirmed] = useState(false);
  const [dpdpConsentAccepted, setDpdpConsentAccepted] = useState(false);
  const [gender, setGender] = useState("Male");
  const [interestedIn, setInterestedIn] = useState("Female");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [countryName, setCountryName] = useState("India");
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState<boolean>(false);
  const [bio, setBio] = useState("");
  const [profession, setProfession] = useState("");
  const [education, setEducation] = useState("Bachelors / Graduate");
  const [height, setHeight] = useState<string>("175");
  const [relationshipIntention, setRelationshipIntention] = useState("LONG_TERM");

  // Catalogs
  const [catalogs, setCatalogs] = useState<{
    interests: Array<{ id: string; name: string; slug: string }>;
    languages: Array<{ id: string; name: string; code: string }>;
  }>({ interests: [], languages: [] });

  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);
  const [selectedLanguageIds, setSelectedLanguageIds] = useState<string[]>([]);

  // Photos (up to 6)
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoInput, setPhotoInput] = useState("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [targetSlotIndex, setTargetSlotIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voice Note (Step 5)
  const [voicePromptUrl, setVoicePromptUrl] = useState<string | null>(null);
  const [voicePromptDuration, setVoicePromptDuration] = useState<number | null>(null);
  const [showVoiceWarning, setShowVoiceWarning] = useState<boolean>(false);

  // Live calculated age
  const calculatedAge = dobString ? calculateAge(new Date(dobString)) : 0;
  const isUnder18 = calculatedAge < 18;

  useEffect(() => {
    fetch("/api/catalogs")
      .then((res) => res.json())
      .then((data) => {
        if (data.interests && data.languages) {
          setCatalogs(data);
          // Preselect 2 defaults
          if (data.interests.length >= 2) {
            setSelectedInterestIds([data.interests[0].id, data.interests[1].id]);
          }
          if (data.languages.length >= 2) {
            setSelectedLanguageIds([data.languages[0].id, data.languages[1].id]);
          }
        }
      })
      .catch((e) => console.error("Failed to load catalogs:", e));
  }, []);

  const handleTriggerUpload = (slotIndex?: number) => {
    setTargetSlotIndex(slotIndex !== undefined ? slotIndex : null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setError("Photo size exceeds 15MB limit");
      return;
    }

    try {
      setIsUploading(true);
      setError(null);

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

      setPhotos((prev) => {
        if (targetSlotIndex !== null && targetSlotIndex < prev.length) {
          const next = [...prev];
          next[targetSlotIndex] = data.url;
          return next;
        } else {
          if (prev.length >= 6) return prev;
          return [...prev, data.url];
        }
      });
    } catch (err: any) {
      console.error("Upload failed:", err);
      setError(err.message || "Failed to upload image. Please try again.");
    } finally {
      setIsUploading(false);
      setTargetSlotIndex(null);
    }
  };

  const handleAddPhoto = () => {
    if (!photoInput.trim()) return;
    if (photos.length >= 6) {
      setError("Maximum 6 photos allowed");
      return;
    }
    setPhotos((prev) => [...prev, photoInput.trim()]);
    setPhotoInput("");
    setError(null);
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (overrideVoiceUrl?: string | null, overrideVoiceDuration?: number | null) => {
    if (isUnder18) {
      setError("Under 18 registration is strictly prohibited.");
      return;
    }
    if (!is18PlusConfirmed) {
      setError("You must explicitly confirm you are at least 18 years old.");
      return;
    }
    if (photos.length === 0) {
      setError("Please upload at least 1 photo to complete your profile.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const finalVoiceUrl = overrideVoiceUrl !== undefined ? overrideVoiceUrl : voicePromptUrl;
      const finalVoiceDuration = overrideVoiceDuration !== undefined ? overrideVoiceDuration : voicePromptDuration;

      const payload = {
        name: name.trim(),
        dob: new Date(dobString).toISOString(),
        is18PlusConfirmed,
        dpdpConsentAccepted,
        gender,
        interestedIn,
        city: city.trim(),
        state: stateName.trim() || undefined,
        country: countryName.trim() || "India",
        latitude: latitude || undefined,
        longitude: longitude || undefined,
        bio: bio.trim() || undefined,
        profession: profession.trim() || undefined,
        education: education.trim() || undefined,
        height: height ? parseInt(height, 10) : undefined,
        relationshipIntention,
        interestIds: selectedInterestIds,
        languageIds: selectedLanguageIds,
        photoUrls: photos,
        voicePromptUrl: finalVoiceUrl || undefined,
        voicePromptDuration: finalVoiceDuration || undefined,
      };

      const res = await fetch("/api/profile/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Onboarding failed");
      }

      onCompleted();
    } catch (err: any) {
      setError(err.message || "Failed to complete onboarding");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePermissionChoice = (choice: "WHILE_USING" | "THIS_TIME" | "DENIED") => {
    setLocationPermission(choice);
    try {
      localStorage.setItem("tmd_location_permission", choice);
    } catch (e) {}

    setShowLocationPopup(false);

    if (choice !== "DENIED") {
      triggerGpsDetect();
    }

    setStep(1);
  };

  const triggerGpsDetect = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      setIsDetectingLocation(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setLatitude(lat);
          setLongitude(lng);

          try {
            // Primary: BigDataCloud Reverse Geocoder
            const res = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
            );
            if (res.ok) {
              const data = await res.json();
              const detectedCity = data.city || data.locality || data.principalSubdivision;
              if (detectedCity) setCity(detectedCity);
              if (data.principalSubdivision) setStateName(data.principalSubdivision);
              if (data.countryName) setCountryName(data.countryName);
            }
          } catch (geoErr) {
            console.warn("Primary reverse geocode failed, attempting OSM fallback:", geoErr);
            // Fallback: OpenStreetMap Nominatim
            try {
              const osmRes = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
              );
              if (osmRes.ok) {
                const osmData = await osmRes.json();
                const addr = osmData.address || {};
                const c = addr.city || addr.town || addr.village || addr.county || addr.state_district;
                if (c) setCity(c);
                if (addr.state) setStateName(addr.state);
                if (addr.country) setCountryName(addr.country);
              }
            } catch (fallbackErr) {
              console.warn("OSM fallback failed:", fallbackErr);
            }
          } finally {
            setIsDetectingLocation(false);
          }
        },
        (err) => {
          console.warn("Geolocation error:", err.message);
          setIsDetectingLocation(false);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  /* ================= UNIFIED ONBOARDING APP SHELL ================= */
  return (
    <div className="w-full max-w-md bg-[#0c0c10] text-white rounded-3xl border border-white/[0.08] shadow-2xl relative box-border overflow-hidden flex flex-col justify-between min-h-[640px] sm:min-h-[720px] select-none">
      {/* Top Header Bar */}
      <header className="px-5 py-3.5 border-b border-zinc-800/80 flex items-center justify-between sticky top-0 bg-[#0c0c10]/95 backdrop-blur-md z-30">
        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-400/50 flex items-center justify-center text-amber-400 transition active:scale-95 shadow-sm"
              aria-label="Back"
            >
              <ChevronLeft className="w-4 h-4 text-amber-400" />
            </button>
          )}
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#D4AF37] via-[#F59E0B] to-[#FFC629] flex items-center justify-center font-black text-xs text-black shadow-md shadow-amber-500/30">
            TMD
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white leading-tight">Create Profile</h2>
            <p className="text-[10px] text-zinc-400 leading-none">The Match Date</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
            {step === 0 ? "Location Setup" : `Step ${step} of 5`}
          </span>
        </div>
      </header>

      {/* Gold Step Progress Bar */}
      <div className="w-full h-1 bg-zinc-800/80 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-[#FFC629] transition-all duration-300 ease-out"
          style={{ width: `${Math.max(12, (step / 5) * 100)}%` }}
        />
      </div>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between overflow-y-auto">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#ef4444] font-medium">
            {error}
          </div>
        )}

        {/* STEP 0: MANDATORY LOCATION PERMISSION */}
        {step === 0 && (
          <div className="flex-1 flex flex-col justify-between space-y-6">
            <div className="text-center pt-2 space-y-2">
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-white leading-tight">
                So, are you from around here?
              </h1>
              <p className="text-xs text-zinc-400 font-medium leading-relaxed max-w-xs mx-auto">
                Set your location to see who&apos;s in your neighborhood or beyond. You won&apos;t be able to match with people otherwise.
              </p>
            </div>

            {/* Center Graphic: Large Circular Badge with Pin */}
            <div className="my-auto py-6 flex flex-col items-center justify-center">
              <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-amber-500/20 via-amber-400/10 to-transparent border border-amber-400/30 flex items-center justify-center shadow-[0_0_50px_rgba(245,158,11,0.2)]">
                <div className="w-20 h-20 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <MapPin className="w-10 h-10 text-[#FFC629] animate-bounce" />
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="space-y-3.5 pb-2">
              <button
                type="button"
                onClick={() => setShowLocationPopup(true)}
                className="w-full py-3.5 px-6 rounded-full font-black text-sm tracking-wide transition-all shadow-xl active:scale-[0.98] bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold shadow-amber-500/25 hover:brightness-105 cursor-pointer"
              >
                Continue
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setShowLocationInfo((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white font-bold transition cursor-pointer"
                >
                  <span>How is my location used?</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      showLocationInfo ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {showLocationInfo && (
                <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-left animate-in slide-in-from-bottom-2 fade-in duration-200 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ChevronUp className="w-4 h-4 text-amber-400" />
                    <h4 className="text-sm font-black text-white">Don&apos;t worry—</h4>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Your location helps us show potential matches nearby or slightly further away. Your exact location is never shared.
                  </p>
                </div>
              )}
            </div>

            {/* Location Permission System Popup Modal */}
            {showLocationPopup && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
                <div className="w-full max-w-sm rounded-3xl bg-[#14141a] border border-white/10 p-6 text-center shadow-2xl animate-in zoom-in-95 duration-150">
                  <div className="w-12 h-12 mx-auto mb-3.5 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-[#FFC629]">
                    <MapPin className="w-6 h-6" />
                  </div>

                  <h3 className="text-sm font-bold text-white mb-2 leading-snug">
                    Allow TMD to access this device&apos;s location?
                  </h3>

                  <p className="text-[11px] text-zinc-400 mb-5 leading-relaxed">
                    TMD uses location to show nearby singles, local events, and distance accuracy.
                  </p>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => handlePermissionChoice("WHILE_USING")}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#FFC629] to-[#F59E0B] text-black font-extrabold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition cursor-pointer"
                    >
                      While using the app
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePermissionChoice("THIS_TIME")}
                      className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs active:scale-95 transition cursor-pointer"
                    >
                      Only this time
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePermissionChoice("DENIED")}
                      className="w-full py-2 px-3 rounded-xl text-zinc-400 hover:text-white font-medium text-xs transition cursor-pointer"
                    >
                      Don&apos;t allow
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 1: Core Identity & Mandatory 18+ Verification */}
        {step === 1 && (
          <div className="space-y-4 w-full box-border flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-black text-white">Basic Info</h3>
              <p className="text-xs text-zinc-400">Tell us your name and details to build your profile</p>
            </div>
            <Input
                label="Full Name"
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            helperText="Name cannot be changed on Free plan"
          />

          <div className="w-full box-border">
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
              Date of Birth (Mandatory)
            </label>
            <input
              type="date"
              value={dobString}
              onChange={(e) => {
                setDobString(e.target.value);
                setError(null);
              }}
              className="w-full block max-w-full box-border px-3.5 py-2.5 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none appearance-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-[#9e9ea8]">Calculated Age:</span>
              <Badge variant={isUnder18 ? "danger" : "verified"}>
                {calculatedAge} Years Old {isUnder18 ? "(Under 18 - Blocked)" : "(Eligible)"}
              </Badge>
            </div>
          </div>

          {isUnder18 && (
            <div className="p-3 rounded-lg bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#ef4444] font-semibold">
              ⛔ Registration Blocked: You must be at least 18 years old to join TMD.
            </div>
          )}

          <div className="p-3 rounded-lg bg-[#0e0e12] border border-[#1e1e26] space-y-2.5 box-border">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={is18PlusConfirmed}
                onChange={(e) => setIs18PlusConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-[#383848] text-amber-500 focus:ring-amber-400"
              />
              <span className="text-xs text-[#9e9ea8] leading-tight">
                I confirm that I am at least 18 years of age and that my provided date of birth is accurate.
              </span>
            </label>

            <div className="pt-2 border-t border-white/5 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                DPDP Itemized Data Consent Notice
              </p>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                TMD collects your <strong>phone/email</strong> (login), <strong>age/gender/preferences &amp; photos/voice</strong> (profile matchmaking), <strong>optional GPS</strong> (city/event discovery via geocoding), and <strong>optional face scan</strong> (verification badge). You can export or delete your data anytime via Account Settings or{" "}
                <Link href="/delete-account" className="underline text-zinc-300" target="_blank">/delete-account</Link>.
              </p>
              <label className="flex items-start gap-2.5 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={dpdpConsentAccepted}
                  onChange={(e) => setDpdpConsentAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-[#383848] text-amber-500 focus:ring-amber-400"
                />
                <span className="text-xs text-[#9e9ea8] leading-tight">
                  I give explicit consent to process my profile data as described and accept the{" "}
                  <Link href="/terms" className="underline text-zinc-200" target="_blank">Terms</Link>,{" "}
                  <Link href="/privacy" className="underline text-zinc-200" target="_blank">Privacy Policy</Link>, &amp;{" "}
                  <Link href="/child-safety" className="underline text-zinc-200" target="_blank">Child Safety Policy</Link>.
                </span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full box-border">
            <div className="w-full box-border">
              <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full block max-w-full box-border px-3 py-2.5 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none cursor-pointer"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-Binary">Non-Binary</option>
              </select>
            </div>

            <div className="w-full box-border">
              <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
                Interested In
              </label>
              <select
                value={interestedIn}
                onChange={(e) => setInterestedIn(e.target.value)}
                className="w-full block max-w-full box-border px-3 py-2.5 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none cursor-pointer"
              >
                <option value="Female">Women</option>
                <option value="Male">Men</option>
                <option value="Everyone">Everyone</option>
              </select>
            </div>
          </div>

          <Button
            variant="primary"
            className="w-full mt-4"
            disabled={!name.trim() || isUnder18 || !is18PlusConfirmed || !dpdpConsentAccepted}
            onClick={() => setStep(2)}
          >
            Continue
          </Button>
        </div>
      )}

      {/* STEP 2: Location, Vocation, Bio & Intention */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Current Location (Country, State, City)
              </label>
              <button
                type="button"
                onClick={triggerGpsDetect}
                disabled={isDetectingLocation}
                className="text-[11px] font-bold text-[#FFC629] flex items-center gap-1 hover:underline disabled:opacity-50 cursor-pointer"
              >
                <MapPin className="w-3 h-3 text-[#FFC629]" />
                <span>{isDetectingLocation ? "Detecting GPS..." : "Auto-detect GPS"}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="w-full p-3.5 rounded-xl bg-zinc-900 border border-zinc-700/80 hover:border-[#FFC629] text-left text-sm transition flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-base shrink-0">📍</span>
                <span className="text-white font-bold truncate">
                  {city
                    ? `${city}${stateName ? `, ${stateName}` : ""}${countryName ? `, ${countryName}` : ""}`
                    : "Select Country, State, City..."}
                </span>
              </div>
              <span className="text-xs font-bold text-amber-400 group-hover:underline shrink-0">
                Choose Dropdown ▾
              </span>
            </button>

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
            {latitude && longitude ? (
              <p className="text-[10px] text-emerald-400 mt-1.5 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                ✓ Auto-detected via GPS: {city ? `${city}, ${stateName}` : `${latitude.toFixed(3)}°, ${longitude.toFixed(3)}°`}
              </p>
            ) : isDetectingLocation ? (
              <p className="text-[10px] text-amber-400 mt-1.5 flex items-center gap-1 font-medium animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin" />
                Detecting current city, state & country...
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Profession"
              placeholder="e.g. Software Engineer"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
            />
            <Input
              label="Height (cm)"
              type="number"
              placeholder="175"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
            />
          </div>

          <div className="w-full box-border">
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
              Education
            </label>
            <div className="relative">
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full block max-w-full box-border px-3.5 py-2.5 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none appearance-none cursor-pointer pr-10"
              >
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
              <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="w-full box-border">
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
              Relationship Intention
            </label>
            <select
              value={relationshipIntention}
              onChange={(e) => setRelationshipIntention(e.target.value)}
              className="w-full block max-w-full box-border px-3.5 py-2.5 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none cursor-pointer"
            >
              <option value="LONG_TERM">Long-term relationship</option>
              <option value="SHORT_TERM_CASUAL">Short-term / casual</option>
              <option value="FRIENDSHIP">New friends</option>
              <option value="NOT_SURE_YET">Not sure yet</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share a short glimpse of your life and passions..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#14141a] border border-[#24242e] text-white text-sm focus:border-[#FFC629] focus:outline-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button variant="primary" className="flex-1" disabled={!city.trim()} onClick={() => setStep(3)}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Interests & Spoken Languages */}
      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-2">
              Select Your Interests
            </label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
              {catalogs.interests.map((item) => {
                const isSelected = selectedInterestIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedInterestIds(
                        isSelected
                           ? selectedInterestIds.filter((id) => id !== item.id)
                          : [...selectedInterestIds, item.id]
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      isSelected
                        ? "bg-[#FFC629] text-black font-bold border-[#FFC629] shadow-sm shadow-amber-500/20"
                        : "bg-[#14141a] text-[#9e9ea8] border-[#24242e] hover:border-[#383848]"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block mb-2">
              Languages You Speak
            </label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
              {catalogs.languages.map((item) => {
                const isSelected = selectedLanguageIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedLanguageIds(
                        isSelected
                          ? selectedLanguageIds.filter((id) => id !== item.id)
                          : [...selectedLanguageIds, item.id]
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      isSelected
                        ? "bg-amber-400 text-black font-bold border-amber-400 shadow-sm shadow-amber-500/20"
                        : "bg-[#14141a] text-[#9e9ea8] border-[#24242e] hover:border-[#383848]"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => setStep(4)}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4: Photos (6 Slots Dating App Grid) */}
      {step === 4 && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#9e9ea8] uppercase tracking-wider block">
                Profile Photos ({photos.length}/6)
              </label>
              {photos.length === 0 && (
                <span className="text-[11px] text-amber-400 font-medium animate-pulse">
                  * 1 photo required
                </span>
              )}
            </div>
            <p className="text-xs text-[#6e6e80] mb-3">
              Add at least 1 photo. Tap any box to select from your phone gallery or camera. Slot 1 is your main discovery photo.
            </p>

            {/* Hidden File Input for Device Gallery / Camera */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />

            {/* 6 Dating App Photo Slots (3x2 Grid) */}
            <div className="grid grid-cols-3 gap-2.5 mb-3.5">
              {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                const photoUrl = photos[slotIdx];
                const isPrimary = slotIdx === 0;

                if (photoUrl) {
                  return (
                    <div
                      key={slotIdx}
                      className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-[#2e2e3d] bg-[#0e0e12] shadow-sm hover:border-[#FFC629]/60 transition-colors"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoUrl}
                        alt={`Profile photo ${slotIdx + 1}`}
                        className="w-full h-full object-cover"
                      />

                      {/* Primary badge for Slot 1 */}
                      {isPrimary && (
                        <span className="absolute top-1.5 left-1.5 bg-gradient-to-r from-[#F59E0B] to-[#FFC629] text-[9px] text-black font-extrabold px-1.5 py-0.5 rounded shadow pointer-events-none">
                          ★ Main
                        </span>
                      )}

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemovePhoto(slotIdx);
                        }}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/75 hover:bg-[#ef4444] text-white text-xs flex items-center justify-center font-bold transition shadow"
                        title="Remove photo"
                      >
                        ✕
                      </button>

                      {/* Tap to replace indicator */}
                      <button
                        type="button"
                        onClick={() => handleTriggerUpload(slotIdx)}
                        className="absolute bottom-1 right-1 p-1 rounded-md bg-black/70 hover:bg-[#FFC629] text-white hover:text-black opacity-80 sm:opacity-0 group-hover:opacity-100 transition text-[10px] flex items-center gap-0.5"
                        title="Replace photo"
                      >
                        <Camera className="w-3 h-3" />
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() => handleTriggerUpload(slotIdx)}
                    disabled={isUploading}
                    className="aspect-[3/4] rounded-xl border-2 border-dashed border-[#262634] hover:border-[#FFC629]/70 hover:bg-amber-400/5 bg-[#101016] flex flex-col items-center justify-center p-2 text-center transition group cursor-pointer focus:outline-none"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#1b1b26] group-hover:bg-[#FFC629] text-[#FFC629] group-hover:text-black flex items-center justify-center mb-1.5 transition font-bold shadow-sm">
                      <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    </div>
                    <span className="text-[10px] font-semibold text-[#666678] group-hover:text-white transition">
                      {isPrimary ? "+ Main" : `+ Slot ${slotIdx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Prominent Gallery Upload Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#161620] hover:bg-[#1e1e2c] border-[#292938] text-white text-xs font-semibold rounded-xl"
              onClick={() => handleTriggerUpload()}
              isLoading={isUploading}
              disabled={isUploading || photos.length >= 6}
            >
              <ImageIcon className="w-4 h-4 text-[#FFC629]" />
              <span>{isUploading ? "Uploading..." : "Upload from Phone Gallery / Camera"}</span>
            </Button>

            {/* Optional Fallback URL input */}
            {photos.length < 6 && (
              <div className="mt-3 pt-3 border-t border-[#1e1e28]">
                <div className="flex gap-2">
                  <Input
                    placeholder="Or paste public photo URL..."
                    value={photoInput}
                    onChange={(e) => setPhotoInput(e.target.value)}
                    className="text-xs"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleAddPhoto}
                    className="shrink-0 text-xs"
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-3">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(3)}>
              Back
            </Button>
            <Button
              variant="primary"
              className="flex-1 whitespace-nowrap"
              disabled={photos.length === 0 || isUploading}
              onClick={() => {
                if (photos.length === 0) {
                  setError("Please upload at least 1 photo to continue.");
                  return;
                }
                setError(null);
                setStep(5);
              }}
            >
              Next: Voice Note ({photos.length}/6) →
            </Button>
          </div>
        </div>
      )}

      {/* STEP 5: VOICE NOTE / AUDIO INTRO */}
      {step === 5 && (
        <div className="flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Mic className="w-5 h-5 text-amber-400" />
                  <span>Voice Note Bio</span>
                </h3>
                <span className="text-[11px] font-black text-black bg-gradient-to-r from-amber-400 to-[#FFC629] px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Audio Intro
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Add an audio intro to your profile. Matches will be able to tap and hear your real voice while swiping!
              </p>
            </div>

            <VoiceNoteRecorder
              initialUrl={voicePromptUrl}
              initialDuration={voicePromptDuration}
              isOnboarding={true}
              canReplace={true}
              onSave={(url, durationSec) => {
                setVoicePromptUrl(url);
                setVoicePromptDuration(durationSec);
                setShowVoiceWarning(false);
                handleSubmit(url, durationSec);
              }}
              onSkip={() => {
                setShowVoiceWarning(true);
              }}
            />

            {/* Incomplete Voice Note Warning Alert */}
            {showVoiceWarning && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>Voice Note Complete Nahi Hua Hai!</span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Aapne voice note record nahi kiya hai. TMD par authentic voice intro wali profiles ko 3x zyada matches aur date requests milti hain. Kya aap abhi record karna chahte hain?
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowVoiceWarning(false)}
                    className="flex-1 py-2 px-3 rounded-full bg-gradient-to-r from-amber-400 to-[#FFC629] text-black text-xs font-black hover:brightness-105 active:scale-95 transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Record Voice Now</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      setShowVoiceWarning(false);
                      handleSubmit(null, null);
                    }}
                    className="py-2 px-3.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-xs font-bold active:scale-95 transition whitespace-nowrap cursor-pointer"
                  >
                    Skip For Now
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-3">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(4)}>
              Back to Photos
            </Button>
            <Button
              variant="primary"
              className="flex-1 whitespace-nowrap"
              isLoading={isLoading}
              onClick={() => {
                if (!voicePromptUrl) {
                  setShowVoiceWarning(true);
                } else {
                  handleSubmit();
                }
              }}
            >
              {voicePromptUrl ? "Complete Profile with Voice ✓" : "Complete Profile"}
            </Button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
