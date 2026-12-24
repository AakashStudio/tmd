"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useDiscovery } from "@/hooks/useDiscovery";
import { AuthModal } from "@/components/auth/AuthModal";
import { OnboardingWizard } from "@/components/profile/OnboardingWizard";
import { BottomNav } from "@/components/navigation/BottomNav";
import { DiscoveryCard } from "@/components/discovery/DiscoveryCard";
import { SwipeControls } from "@/components/discovery/SwipeControls";
import { MatchModal } from "@/components/discovery/MatchModal";
import { SwipeLimitModal } from "@/components/discovery/SwipeLimitModal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Sparkles, RefreshCw, Flame, ShieldCheck, Heart, MapPin, Compass, ChevronDown } from "lucide-react";
import Link from "next/link";

import { SplashScreen } from "@/components/auth/SplashScreen";
import { MeetupAuthHero } from "@/components/auth/MeetupAuthHero";
import { ProfileDetailSheet } from "@/components/discovery/ProfileDetailSheet";
import { LocationPickerModal } from "@/components/profile/LocationPickerModal";
import { UserAvatar } from "@/components/ui/UserAvatar";

export default function HomePage() {
  const { user, isLoading: authLoading, hasProfile, refreshUser } = useAuth();
  const { profile, entitlements, isLoading: profileLoading, refreshProfile, updateProfile } = useProfile();
  const [showSplash, setShowSplash] = useState<boolean>(false);
  const [splashResolved, setSplashResolved] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (user) {
      sessionStorage.setItem("tmd_splash_seen", "1");
      setShowSplash(false);
      setSplashResolved(true);
    } else if (!authLoading) {
      if (sessionStorage.getItem("tmd_splash_seen") !== "1") {
        setShowSplash(true);
      }
      setSplashResolved(true);
    }
  }, [authLoading, user]);
  const [isProfileSheetOpen, setIsProfileSheetOpen] = useState<boolean>(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [isSavingLocation, setIsSavingLocation] = useState<boolean>(false);
  const [locationToast, setLocationToast] = useState<string | null>(null);

  const {
    candidates,
    currentCandidate,
    hasMore,
    isLoading: feedLoading,
    error: feedError,
    clearError: clearFeedError,
    isSwiping,
    canRewind,
    activeMatch,
    setActiveMatch,
    swipeLimitInfo,
    setSwipeLimitInfo,
    swipe,
    rewind,
    refresh,
    swipeCount,
    swipesRemaining,
    totalLimit,
    showLearningReminder,
    setShowLearningReminder,
  } = useDiscovery();

  useEffect(() => {
    if (user?.id && hasProfile) {
      refresh();
    }
  }, [user?.id, hasProfile, refresh]);

  const handleSaveLocation = async (loc: {
    city: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }) => {
    setIsSavingLocation(true);
    try {
      await updateProfile({
        city: loc.city,
        state: loc.state || null,
        country: loc.country || "India",
        ...(loc.latitude ? { latitude: loc.latitude } : {}),
        ...(loc.longitude ? { longitude: loc.longitude } : {}),
      });
      setIsLocationModalOpen(false);
      setLocationToast(`Location switched to ${loc.city}! 📍`);
      setTimeout(() => setLocationToast(null), 3000);
      await refresh();
    } catch (err: any) {
      alert(err.message || "Failed to update location");
    } finally {
      setIsSavingLocation(false);
    }
  };

  const handleQuickSwitchCity = async (cityName: string, stateName?: string) => {
    setIsSavingLocation(true);
    try {
      await updateProfile({
        city: cityName,
        state: stateName || null,
        country: "India",
      });
      setLocationToast(`Switched to ${cityName}! 📍`);
      setTimeout(() => setLocationToast(null), 3000);
      await refresh();
    } catch (err: any) {
      alert(err.message || "Failed to switch city");
    } finally {
      setIsSavingLocation(false);
    }
  };

  if (showSplash) {
    return (
      <SplashScreen
        onFinish={() => {
          if (typeof window !== "undefined") {
            sessionStorage.setItem("tmd_splash_seen", "1");
          }
          setShowSplash(false);
        }}
        durationMs={1800}
      />
    );
  }

  if (authLoading || profileLoading || (!user && !splashResolved)) {
    return (
      <div className="min-h-screen bg-[#121110] flex items-center justify-center text-[#F5F4F2]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
          <p className="text-xs text-[#A8A39B]">Loading TMD...</p>
        </div>
      </div>
    );
  }

  // 1. Not Authenticated State -> Meetup Design Auth Hero
  if (!user) {
    return (
      <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
        <MeetupAuthHero
          onSuccess={() => {
            refreshUser();
            refreshProfile();
          }}
        />
      </div>
    );
  }

  // 2. Authenticated but Incomplete Profile -> Onboarding Flow
  if (!hasProfile || !profile) {
    return (
      <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
        <OnboardingWizard
          onCompleted={() => {
            refreshUser();
            refreshProfile();
          }}
        />
      </div>
    );
  }

  // 3. Authenticated & Onboarded -> Core Dating Discovery Engine
  const currentUserPhoto = profile.photos?.find((p) => p.isPrimary)?.url || profile.photos?.[0]?.url;

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-4 sm:py-8 px-3 sm:px-4 w-full box-border overflow-x-hidden">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] rounded-2xl border border-[#2e2c28] shadow-xl relative box-border overflow-hidden flex flex-col justify-between pb-24">
        {/* Top Bar */}
      <header className="px-5 py-3 border-b border-[#2e2c28] flex items-center justify-between sticky top-0 bg-[#191816]/95 backdrop-blur-md z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FFC629] flex items-center justify-center font-bold text-sm text-[#121110] shadow-sm">
            TMD
          </div>
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#22201d] border border-[#FFC629]/45 hover:border-[#FFC629] text-xs font-semibold text-[#F5F4F2] transition active:scale-95 cursor-pointer"
            title="Change Discovery Location"
          >
            <MapPin className="w-3.5 h-3.5 text-[#FFC629] shrink-0" />
            <span className="max-w-[125px] truncate">{profile.city || "Select City"}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#FFC629] shrink-0" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/plan">
            <Badge variant={entitlements?.isPro ? "pro" : "neutral"} className="cursor-pointer">
              {entitlements?.isPro ? "PRO Tier" : "Upgrade"}
            </Badge>
          </Link>
          <Link href="/settings">
            <div className="w-8 h-8 rounded-full border border-[#35322d] overflow-hidden bg-[#22201d]">
              <UserAvatar src={currentUserPhoto} alt="Profile" />
            </div>
          </Link>
        </div>
      </header>

      {/* Floating Location / Action Toast */}
      {(locationToast || feedError) && (
        <div
          onClick={() => {
            setLocationToast(null);
            clearFeedError();
          }}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] px-4 py-2.5 rounded-lg bg-[#22201d]/95 border border-[#FFC629]/45 text-[#FFC629] text-xs font-semibold shadow-xl backdrop-blur-md animate-in slide-in-from-top-2 fade-in text-center cursor-pointer"
        >
          {locationToast || feedError}
        </div>
      )}

      {/* Main Discovery Deck Area */}
      <main className="flex-1 px-5 py-2 flex flex-col items-center justify-start relative max-w-md w-full mx-auto">
        {feedLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A8A39B]">Finding dates near {profile.city}...</p>
          </div>
        ) : hasMore && currentCandidate ? (
          <div className="w-full flex flex-col items-center space-y-2">
            {/* Top 5-Likes Milestone Reminder Pill (Learning your type) */}
            {showLearningReminder && swipesRemaining !== null && swipesRemaining > 0 && (
              <div className="w-full max-w-sm mx-auto mb-1 animate-in slide-in-from-top-2 fade-in duration-300">
                <div className="w-full bg-[#F5F4F2] text-[#121110] rounded-xl px-4 py-2.5 flex items-center justify-between shadow-lg border border-[#2e2c28]/15 select-none">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                      <Heart className="w-3.5 h-3.5 fill-[#FFC629] text-[#FFC629]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold text-[#121110] leading-tight">
                        Learning your type
                      </span>
                      <span className="text-[11px] font-medium text-[#524E48] leading-tight">
                        Send {swipesRemaining} more Likes to get started
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLearningReminder(false)}
                    className="w-6 h-6 rounded-md text-[#6E6A63] hover:text-[#121110] hover:bg-black/5 flex items-center justify-center text-[10px] font-bold transition ml-2 shrink-0 cursor-pointer"
                    aria-label="Dismiss"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Card Deck */}
            <DiscoveryCard
              candidate={currentCandidate}
              onOpenProfile={() => setIsProfileSheetOpen(true)}
            />

            {/* Bottom Swipe Action Controls */}
            <SwipeControls
              onPass={() => swipe("PASS")}
              onLike={() => swipe("LIKE")}
              onRewind={rewind}
              disabled={isSwiping}
              canRewind={Boolean(canRewind && entitlements?.canRewind)}
            />

            {/* Full Profile Details Sheet (Matches User Reference Screenshots) */}
            <ProfileDetailSheet
              candidate={currentCandidate}
              isOpen={isProfileSheetOpen}
              onClose={() => setIsProfileSheetOpen(false)}
              onLike={(options) => swipe("LIKE", options)}
              onPass={() => swipe("PASS")}
            />
          </div>
        ) : (
          /* Empty Discovery State -> Location Range Booster Card */
          <div className="w-full max-w-sm text-center py-4 px-2 space-y-4 animate-in fade-in">
            {/* Top Sparkle & Header */}
            <div className="space-y-2">
              <div className="w-14 h-14 mx-auto rounded-xl bg-[#22201d] border border-[#35322d] flex items-center justify-center shadow-sm">
                <Sparkles className="w-7 h-7 text-[#FFC629]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[#F5F4F2]">All Caught Up!</h3>
                <p className="text-xs text-[#A8A39B] leading-relaxed px-2">
                  You&apos;ve seen all active profiles in{" "}
                  <span className="text-[#FFC629] font-semibold">{profile.city}</span> for now.
                </p>
              </div>
            </div>

            {/* Prominent Location Card (Range Booster) */}
            <div className="w-full rounded-xl bg-[#22201d] border border-[#FFC629]/30 p-4 space-y-3.5 shadow-lg text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5 text-[#FFC629]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FFC629] block">
                      Location & Matches Booster
                    </span>
                    <h4 className="text-sm font-bold text-[#F5F4F2] flex items-center gap-1">
                      <span>Expand Discovery Range</span>
                    </h4>
                  </div>
                </div>
                {entitlements?.isPro || entitlements?.planCode === "TIER_149" ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-[#FFC629] border border-amber-400/35">
                    ⚡ Unlimited
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#191816] text-[#C9C6C1] border border-[#35322d]">
                    {entitlements?.locationChangesRemaining ?? 3} Free Left
                  </span>
                )}
              </div>

              <p className="text-[11px] text-[#C9C6C1] leading-relaxed">
                Yahan matches khatam ho gaye? Location change karke doosre shehar ke verified singles ko unlock karein aur matches ki range badhayein!
              </p>

              {/* Big Change Location Button */}
              <button
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                disabled={isSavingLocation}
                className="w-full py-3 px-4 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-xs tracking-wide shadow-sm active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#121110]" />
                <span>{isSavingLocation ? "Updating Location..." : "Change City / Location 📍"}</span>
              </button>

              {/* Quick Hubs 1-Tap Switch */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-semibold text-[#A8A39B] uppercase tracking-wider flex items-center gap-1">
                  <span>🔥</span> Or Explore Popular Hubs:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { city: "Indore", state: "Madhya Pradesh" },
                    { city: "Bhopal", state: "Madhya Pradesh" },
                    { city: "Delhi", state: "Delhi" },
                    { city: "Mumbai", state: "Maharashtra" },
                    { city: "Pune", state: "Maharashtra" },
                    { city: "Bangalore", state: "Karnataka" },
                  ].map((hub) => (
                    <button
                      key={hub.city}
                      type="button"
                      disabled={isSavingLocation || profile.city?.toLowerCase() === hub.city.toLowerCase()}
                      onClick={() => handleQuickSwitchCity(hub.city, hub.state)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition active:scale-95 ${
                        profile.city?.toLowerCase() === hub.city.toLowerCase()
                          ? "bg-[#FFC629] text-[#121110] cursor-default"
                          : "bg-[#191816] border border-[#35322d] text-[#C9C6C1] hover:border-[#FFC629]/45 hover:text-[#F5F4F2] cursor-pointer"
                      }`}
                    >
                      📍 {hub.city}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Check Again / Plan Upsell */}
            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={refresh}
                className="w-full py-2.5 px-4 rounded-lg bg-[#252320] hover:bg-[#2f2c28] border border-[#3a3630] text-[#E5E2DC] font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Check {profile.city} Again
              </button>
              {!entitlements?.canSelectCity && (
                <Link
                  href="/plan"
                  className="w-full py-2 px-3 rounded-lg bg-amber-500/10 border border-amber-400/30 text-[#FFC629] text-[11px] font-semibold hover:bg-amber-400/20 transition text-center"
                >
                  Unlock Unlimited City Hopping with Gold (₹49) →
                </Link>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Reciprocal Match Celebration Modal */}
      {activeMatch && (
        <MatchModal
          match={activeMatch}
          currentUserPhotoUrl={currentUserPhoto}
          onClose={() => setActiveMatch(null)}
        />
      )}

      {/* Swipe Limit Exhaustion Modal */}
      {swipeLimitInfo && (
        <SwipeLimitModal
          info={swipeLimitInfo}
          onClose={() => setSwipeLimitInfo(null)}
        />
      )}

      {/* Worldwide Country / State / City Location Picker Modal */}
      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentCity={profile?.city}
        currentState={profile?.state}
        currentCountry={profile?.country}
        onSave={handleSaveLocation}
        isSaving={isSavingLocation}
      />

      <BottomNav />
      </div>
    </div>
  );
}
