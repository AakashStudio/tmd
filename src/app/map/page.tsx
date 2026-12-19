"use client";

import React, { useState, useEffect } from "react";
import { BottomNav } from "@/components/navigation/BottomNav";
import {
  MapPin,
  Calendar,
  Users,
  Plus,
  Lock,
  Sparkles,
  ShieldCheck,
  Home,
  Check,
  Clock,
  X,
  ZoomIn,
  ZoomOut,
  Compass,
  Layers,
  ExternalLink,
  Ticket,
  Flag,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EventTicketBookingModal } from "@/components/events/EventTicketBookingModal";

interface EventItem {
  id: string;
  title: string;
  category: string;
  description: string;
  coverPhotoUrl: string | null;
  startDateTime: string;
  endDateTime: string;
  venue: string;
  address: string;
  googleMapsUrl?: string | null;
  isResidential: boolean;
  minAge: number;
  capacity: number;
  seatsLeft: number;
  feeInRupees: number;
  isPaid: boolean;
  entryFee: number;

  // BookMyShow Pricing & Marketplace:
  malePassPrice?: number;
  femalePassPrice?: number;
  couplePassPrice?: number;
  generalPassPrice?: number;
  fnbCoverIncluded?: string | null;
  convenienceFee?: number;
  myTicket?: {
    id: string;
    ticketCode: string;
    ticketType: string;
    quantity: number;
    totalAmountInRupees: number;
    checkedIn: boolean;
  } | null;

  requireLinkedin: boolean;
  isLinkedinMandatory: boolean;
  organizerLinkedin?: string | null;
  attendanceMode: string;
  organizer: {
    id: string;
    name: string;
    photoUrl: string | null;
    isVerified: boolean;
  };
  attendeeCount: number;
  sampleAttendees: Array<{
    userId: string;
    name: string;
    photoUrl: string | null;
  }>;
  myAttendanceStatus: string | null;
  isOrganizer: boolean;
}

const AVAILABLE_TAGS = [
  "🎵 Live Music",
  "🎧 DJ Night",
  "🍹 Drinks & Cocktails",
  "💃 Dance Floor",
  "🍻 Pub & Bar",
  "☕ Coffee & Hangout",
  "🍕 Food & Snacks",
  "🎲 Games & Icebreakers",
  "🎤 Standup Comedy",
  "🥂 Free Welcome Drink",
];

const getInitialStartDateTime = () => {
  const d = new Date();
  d.setHours(d.getHours() + 2);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function MapPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, entitlements } = useProfile();
  const isPro = Boolean(entitlements?.canCreateEvents || entitlements?.isPro);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"map" | "list" | "my">("map");
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [selectedPinEvent, setSelectedPinEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showHostUpgradePrompt, setShowHostUpgradePrompt] = useState<boolean>(false);
  const [bookingModalEvent, setBookingModalEvent] = useState<EventItem | null>(null);

  const handleHostClick = () => {
    if (!entitlements?.canCreateEvents) {
      setShowHostUpgradePrompt(true);
    } else {
      setShowCreateModal(true);
    }
  };

  // Form State for creating events
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Cafe Mixer");
  const [newVenue, setNewVenue] = useState("");
  const [newGoogleMapsUrl, setNewGoogleMapsUrl] = useState("");
  const [newStart, setNewStart] = useState(getInitialStartDateTime());
  const [newDesc, setNewDesc] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "🎵 Live Music",
    "🍹 Drinks & Cocktails",
  ]);
  const [newIsPaid, setNewIsPaid] = useState<boolean>(true);
  const [newEntryFee, setNewEntryFee] = useState<string>("299");
  const [newMalePassPrice, setNewMalePassPrice] = useState<string>("299");
  const [newFemalePassPrice, setNewFemalePassPrice] = useState<string>("149");
  const [newCouplePassPrice, setNewCouplePassPrice] = useState<string>("499");
  const [showAdvancedPricing, setShowAdvancedPricing] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hostAgreementAccepted, setHostAgreementAccepted] = useState<boolean>(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Join Request Modal State
  const [requestModalEvent, setRequestModalEvent] = useState<EventItem | null>(null);
  const [requestLinkedinUrl, setRequestLinkedinUrl] = useState<string>("");
  const [requestNote, setRequestNote] = useState<string>("");
  const [requestSafetyAccepted, setRequestSafetyAccepted] = useState<boolean>(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState<boolean>(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  // Report Event Modal State
  const [reportModalEvent, setReportModalEvent] = useState<EventItem | null>(null);
  const [reportReason, setReportReason] = useState<string>("Unsafe Venue / Suspicious Host");
  const [reportDetails, setReportDetails] = useState<string>("");
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);

  // Organizer Manage Requests Modal State
  const [manageModalEvent, setManageModalEvent] = useState<EventItem | null>(null);
  const [manageLoading, setManageLoading] = useState<boolean>(false);
  const [managePendingAttendees, setManagePendingAttendees] = useState<Array<{
    id: string;
    userId: string;
    name: string;
    age?: number;
    city?: string;
    photoUrl: string | null;
    linkedinUrl: string | null;
    note: string | null;
    joinedAt: string;
  }>>([]);
  const [manageApprovedAttendees, setManageApprovedAttendees] = useState<Array<{
    id: string;
    userId: string;
    name: string;
    age?: number;
    city?: string;
    photoUrl: string | null;
    linkedinUrl: string | null;
    note: string | null;
    joinedAt: string;
  }>>([]);
  const [reviewingAttendeeId, setReviewingAttendeeId] = useState<string | null>(null);

  const categories = [
    "ALL",
    "House Party",
    "Standup",
    "Dinner",
    "Sports",
    "Music",
    "Networking",
  ];

  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      const url =
        selectedCategory === "ALL"
          ? "/api/events"
          : `/api/events?category=${encodeURIComponent(selectedCategory)}`;
      const [res, myRes] = await Promise.all([
        fetch(url, { cache: "no-store" }),
        fetch("/api/events?scope=my", { cache: "no-store" }),
      ]);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
      if (myRes.ok) {
        const myData = await myRes.json();
        setMyEvents(myData.events || []);
      }
    } catch (err) {
      console.error("Error loading events:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [selectedCategory]);

  const loadManageAttendees = async (eventId: string) => {
    setManageLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (res.ok) {
        const data = await res.json();
        setManagePendingAttendees(data.event?.pendingAttendees || []);
        setManageApprovedAttendees(data.event?.approvedAttendees || []);
      }
    } catch (e) {
      console.error("Failed to load attendees", e);
    } finally {
      setManageLoading(false);
    }
  };

  const handleReviewAttendee = async (eventId: string, attendeeId: string, action: "APPROVE" | "REJECT") => {
    setReviewingAttendeeId(attendeeId);
    try {
      const res = await fetch(`/api/events/${eventId}/review-attendee`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendeeId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update attendee status");
      }
      await loadManageAttendees(eventId);
      await fetchEvents();
    } catch (err: any) {
      alert(err.message || "Failed to review attendee");
    } finally {
      setReviewingAttendeeId(null);
    }
  };

  const handleReportEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalEvent) return;
    setIsSubmittingReport(true);
    try {
      const res = await fetch("/api/safety/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedEventId: reportModalEvent.id,
          reason: reportReason,
          details: reportDetails.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit report");
      alert("Event report submitted to TMD Safety Operations. Thank you!");
      setReportModalEvent(null);
      setReportDetails("");
    } catch (err: any) {
      alert(err.message || "Could not submit report.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleJoinRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestModalEvent) return;
    if (!requestSafetyAccepted) {
      setRequestError("Please accept the Offline Meetup Safety & Liability Waiver before requesting to join.");
      return;
    }

    if (requestModalEvent.requireLinkedin && requestModalEvent.isLinkedinMandatory) {
      if (!requestLinkedinUrl.trim()) {
        setRequestError("LinkedIn profile URL is mandatory for this event.");
        return;
      }
      const urlRegex = /^https?:\/\/(www\.)?linkedin\.com\/.*$/i;
      if (!urlRegex.test(requestLinkedinUrl.trim())) {
        setRequestError("Please enter a valid LinkedIn URL (e.g. https://linkedin.com/in/yourname).");
        return;
      }
    }

    setIsSubmittingRequest(true);
    setRequestError(null);
    try {
      const res = await fetch(`/api/events/${requestModalEvent.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linkedinUrl: requestLinkedinUrl.trim(),
          note: requestNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send join request");
      }
      alert(data.message || "Your join request has been submitted to the organizer!");
      setRequestModalEvent(null);
      setRequestLinkedinUrl("");
      setRequestNote("");
      await fetchEvents();
    } catch (err: any) {
      setRequestError(err.message || "Failed to submit request.");
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveVenue = newVenue.trim();

    if (!newTitle.trim() || !effectiveVenue || !newStart || !newDesc.trim()) {
      alert("Please enter event name, venue name, date and short description.");
      return;
    }
    if (!hostAgreementAccepted) {
      alert("Please accept the Host Safety & Legal Responsibility Agreement before publishing.");
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedFee = newIsPaid ? parseInt(newEntryFee, 10) || 299 : 0;
      const malePrice = newMalePassPrice ? parseInt(newMalePassPrice, 10) || parsedFee : parsedFee;
      const femalePrice = newFemalePassPrice ? parseInt(newFemalePassPrice, 10) : Math.max(99, Math.round(malePrice * 0.5));
      const couplePrice = newCouplePassPrice ? parseInt(newCouplePassPrice, 10) : Math.round(malePrice * 1.6);

      const startDate = new Date(newStart);
      const endDate = new Date(startDate.getTime() + 4 * 60 * 60 * 1000); // Default 4 hours duration

      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          description: newDesc.trim(),
          venue: effectiveVenue,
          address: effectiveVenue,
          googleMapsUrl: newGoogleMapsUrl.trim() || null,
          isResidential: false,
          capacity: 50,
          startDateTime: startDate.toISOString(),
          endDateTime: endDate.toISOString(),
          attendanceMode: "REQUEST_APPROVAL",
          minAge: 18,
          isPaid: newIsPaid,
          entryFee: parsedFee,
          feeInPaise: parsedFee * 100,
          malePassPrice: malePrice,
          femalePassPrice: femalePrice,
          couplePassPrice: couplePrice,
          generalPassPrice: parsedFee,
          fnbCoverIncluded: selectedTags.length > 0 ? selectedTags.join(" • ") : null,
          requireLinkedin: false,
          isLinkedinMandatory: false,
          hostAgreementAccepted,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create event");
      }

      alert("Event published successfully! 🎉");
      setShowCreateModal(false);
      // Reset form
      setNewTitle("");
      setNewVenue("");
      setNewGoogleMapsUrl("");
      setNewDesc("");
      setSelectedTags(["🎵 Live Music", "🍹 Drinks & Cocktails"]);
      setNewIsPaid(true);
      setNewEntryFee("299");
      setNewMalePassPrice("299");
      setNewFemalePassPrice("149");
      setNewCouplePassPrice("499");
      setSelectedCategory("ALL");
      await fetchEvents();
    } catch (err: any) {
      alert(err.message || "Failed to create event");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#121110] flex flex-col items-center justify-start py-0 sm:py-6 px-0 sm:px-4 w-full box-border">
      <div className="w-full max-w-md bg-[#191816] text-[#F5F4F2] sm:rounded-2xl border-x-0 sm:border border-[#2e2c28] shadow-xl relative box-border flex flex-col pb-24">
        {/* Top Header — Spacious Sticky Top */}
        <header className="px-5 py-4 border-b border-[#2e2c28] flex items-center justify-between sticky top-0 bg-[#191816]/95 backdrop-blur-md z-40 sm:rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-[#FFC629]">
              <MapPin className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="space-y-0.5">
              <h1 className="font-bold text-base tracking-tight text-[#F5F4F2]">Events &amp; Mixers</h1>
              <span className="text-[11px] text-[#A8A39B] block">Curated Singles Dates</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleHostClick}
            className="py-2 px-4 rounded-full bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 text-[#121110] text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Host Event
          </button>
        </header>

      {/* Category Filter Chips */}
      <div className="px-5 py-3.5 flex gap-2.5 overflow-x-auto scrollbar-none border-b border-[#2e2c28] bg-[#191816]">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === cat
                ? "bg-[#FFC629] text-[#121110] font-bold border border-[#FFC629]"
                : "bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2] border border-[#35322d] hover:border-[#FFC629]/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* View Switcher Bar */}
      <div className="px-5 py-3 flex items-center justify-between gap-3 border-b border-[#2e2c28] bg-[#161513] overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 bg-[#22201d] p-1 rounded-xl border border-[#35322d] text-xs shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              viewMode === "map"
                ? "bg-[#FFC629] text-[#121110] shadow-sm"
                : "text-[#A8A39B] hover:text-[#F5F4F2]"
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> Map
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              viewMode === "list"
                ? "bg-[#FFC629] text-[#121110] shadow-sm"
                : "text-[#A8A39B] hover:text-[#F5F4F2]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("my")}
            className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              viewMode === "my"
                ? "bg-[#FFC629] text-[#121110] shadow-sm"
                : "text-[#A8A39B] hover:text-[#F5F4F2]"
            }`}
          >
            <Ticket className="w-3.5 h-3.5" /> My Events ({myEvents.length})
          </button>
        </div>

        <div className="text-[11px] text-[#A8A39B] flex items-center gap-1.5 font-medium shrink-0 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-[#FFC629]" />
          <span>{events.length} active</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-5 py-6 space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#FFC629] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A8A39B]">Locating events near you...</p>
          </div>
        ) : viewMode === "my" ? (
          /* MY HOSTED & PARTICIPATING EVENTS VIEW */
          <div className="space-y-6">
            {myEvents.length === 0 ? (
              <div className="rounded-2xl bg-[#22201d] border border-[#35322d] p-8 text-center space-y-3">
                <Ticket className="w-8 h-8 text-[#FFC629] mx-auto" />
                <h3 className="font-bold text-[#F5F4F2] text-sm">No Hosted or Joined Events Yet</h3>
                <p className="text-xs text-[#A8A39B] leading-relaxed">
                  Events you host, RSVP to, or buy passes for will appear here (both upcoming and past).
                </p>
              </div>
            ) : (
              <>
                {(() => {
                  const hosted = myEvents.filter((ev) => ev.isOrganizer);
                  const participating = myEvents.filter((ev) => !ev.isOrganizer);
                  const nowTs = Date.now();
                  return (
                    <>
                      <div className="space-y-4">
                        <h3 className="text-xs font-bold text-[#FFC629] uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" /> Hosted By You ({hosted.length})
                        </h3>
                        {hosted.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] text-xs text-[#959088]">
                            You haven&apos;t hosted any events yet.
                          </div>
                        ) : (
                          hosted.map((ev) => {
                            const isPast = new Date(ev.endDateTime).getTime() < nowTs;
                            return (
                              <Card key={ev.id} className="p-4 bg-[#22201d] border-[#35322d] space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/30">
                                        {ev.category}
                                      </span>
                                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${isPast ? "bg-[#2a2723] text-[#A8A39B]" : "bg-emerald-500/15 text-emerald-400"}`}>
                                        {isPast ? "Completed" : "Upcoming"}
                                      </span>
                                    </div>
                                    <h4 className="font-bold text-sm text-[#F5F4F2] mt-1.5">{ev.title}</h4>
                                    <p className="text-xs text-[#A8A39B] mt-0.5">
                                      📍 {ev.venue} • {new Date(ev.startDateTime).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <span className="text-[11px] text-[#A8A39B] shrink-0">
                                    {ev.attendeeCount}/{ev.capacity}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManageModalEvent(ev);
                                    loadManageAttendees(ev.id);
                                  }}
                                  className="w-full py-2 rounded-lg font-semibold text-xs text-[#F5F4F2] bg-[#2a2723] hover:bg-[#35322d] border border-[#3a3630] transition flex items-center justify-center gap-1.5"
                                >
                                  <Users className="w-3.5 h-3.5 text-[#FFC629]" /> Manage Guest List &amp; Requests
                                </button>
                              </Card>
                            );
                          })
                        )}
                      </div>

                      <div className="space-y-4 pt-2">
                        <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Ticket className="w-3.5 h-3.5" /> Participating &amp; Past Events ({participating.length})
                        </h3>
                        {participating.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#22201d] border border-[#35322d] text-xs text-[#959088]">
                            You haven&apos;t joined or booked any events yet.
                          </div>
                        ) : (
                          participating.map((ev) => {
                            const isPast = new Date(ev.endDateTime).getTime() < nowTs;
                            return (
                              <Card key={ev.id} className="p-4 bg-[#22201d] border-[#35322d] space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#2a2723] text-[#C9C6C1]">
                                        {ev.category}
                                      </span>
                                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${isPast ? "bg-[#2a2723] text-[#A8A39B]" : "bg-emerald-500/15 text-emerald-400"}`}>
                                        {isPast ? "Attended / Past" : ev.myTicket || ev.myAttendanceStatus === "APPROVED" ? "Confirmed" : ev.myAttendanceStatus || "Requested"}
                                      </span>
                                    </div>
                                    <h4 className="font-bold text-sm text-[#F5F4F2] mt-1.5">{ev.title}</h4>
                                    <p className="text-xs text-[#A8A39B] mt-0.5">
                                      📍 {ev.venue} • {new Date(ev.startDateTime).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                                {ev.myTicket && (
                                  <button
                                    type="button"
                                    onClick={() => setBookingModalEvent(ev)}
                                    className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                                  >
                                    <Ticket className="w-3.5 h-3.5" /> View Digital Pass ({ev.myTicket.ticketCode})
                                  </button>
                                )}
                              </Card>
                            );
                          })
                        )}
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </div>
        ) : events.length === 0 ? (
          <div className="relative w-full rounded-xl bg-[#22201d] border border-[#35322d] p-8 py-12 text-center overflow-hidden shadow-lg">
            {/* Ambient Radar Rings */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-40 h-40 rounded-full border border-[#FFC629]/15 opacity-40" />
              <div className="absolute w-60 h-60 rounded-full border border-[#FFC629]/10" />
              <div className="absolute w-80 h-80 rounded-full border border-[#FFC629]/5" />
            </div>

            <div className="relative z-10 space-y-4 max-w-xs mx-auto">
              <div className="relative w-16 h-16 mx-auto rounded-xl bg-[#191816] border border-[#35322d] flex items-center justify-center shadow-sm">
                <Compass className="w-8 h-8 text-[#FFC629]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-bold text-[#F5F4F2] text-base tracking-tight">
                  No Events in this Category Yet
                </h3>
                <p className="text-xs text-[#A8A39B] leading-relaxed">
                  Be the first to host a meetup, house party, or activity for local singles in your city!
                </p>
              </div>
              <button
                onClick={handleHostClick}
                className="w-full py-3 px-5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 text-[#121110] font-bold text-xs transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" /> Create the First Event
              </button>
            </div>
          </div>
        ) : viewMode === "map" ? (
          /* INTERACTIVE RADAR / MAP VIEW */
          <div className="space-y-3">
            <div className="relative w-full h-[460px] rounded-xl bg-[#141311] border border-[#2e2c28] overflow-hidden shadow-lg flex flex-col justify-between p-4">
              {/* Map Background Grid & Radar Rings */}
              <div
                className="absolute inset-0 pointer-events-none transition-transform duration-300"
                style={{
                  transform: `scale(${zoomLevel})`,
                  backgroundImage:
                    "radial-gradient(circle at center, rgba(255,198,41,0.06) 0, rgba(18,17,16,0) 65%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 32px 32px, 32px 32px",
                }}
              >
                {/* Radar Rings */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-[#FFC629]/20" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-[#FFC629]/10" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full border border-[#FFC629]/5" />
                
                {/* Center User Location Beacon */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-auto">
                  <div className="relative">
                    <div className="w-5 h-5 rounded-full bg-[#FFC629] border-2 border-[#121110] shadow-md" />
                    <div className="absolute -inset-2 rounded-full border border-[#FFC629]/45 animate-ping" />
                  </div>
                </div>
              </div>

              {/* Map Floating Controls */}
              <div className="relative z-10 flex items-center justify-between pointer-events-auto">
                <div className="bg-[#191816]/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#35322d] text-[11px] font-semibold text-[#C9C6C1] flex items-center gap-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#FFC629]" />
                  <span>Interactive Map ({Math.round(zoomLevel * 100)}%)</span>
                </div>

                <div className="flex items-center gap-1 bg-[#191816]/90 backdrop-blur-md p-1 rounded-lg border border-[#35322d] shadow-sm">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((prev) => Math.min(prev + 0.25, 2.0))}
                    className="p-1.5 rounded-md text-[#C9C6C1] hover:text-[#F5F4F2] hover:bg-[#2a2723] transition"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((prev) => Math.max(prev - 0.25, 0.75))}
                    className="p-1.5 rounded-md text-[#C9C6C1] hover:text-[#F5F4F2] hover:bg-[#2a2723] transition"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Interactive Event Pins on Canvas */}
              <div
                className="absolute inset-0 pointer-events-auto transition-transform duration-300"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                {events.map((event, idx) => {
                  // Distribute pins across the map deterministically around the center
                  const total = events.length;
                  const angle = (idx / total) * 2 * Math.PI - Math.PI / 2;
                  const radius = 30 + (idx % 2 === 0 ? 8 : -8); // percentage radius
                  const topPercent = 50 + radius * Math.sin(angle) * 0.75;
                  const leftPercent = 50 + radius * Math.cos(angle) * 0.85;

                  const isSelected = selectedPinEvent?.id === event.id;

                  return (
                    <div
                      key={event.id}
                      style={{ top: `${topPercent}%`, left: `${leftPercent}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
                      onClick={() => setSelectedPinEvent(event)}
                    >
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold shadow-lg transition-all duration-200 ${
                          isSelected
                            ? "bg-[#FFC629] text-[#121110] font-bold scale-105 ring-2 ring-[#FFC629] z-30"
                            : "bg-[#191816]/95 text-[#E5E2DC] border border-[#35322d] hover:bg-[#252320] hover:border-[#FFC629]"
                        }`}
                      >
                        <MapPin
                          className={`w-3 h-3 ${isSelected ? "text-[#121110]" : "text-[#FFC629]"}`}
                        />
                        <span className="truncate max-w-[85px]">{event.venue}</span>
                        {event.isPaid && event.entryFee > 0 ? (
                          <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold ${
                            isSelected ? "bg-black/15 text-[#121110]" : "bg-[#FFC629]/15 text-[#FFC629]"
                          }`}>
                            ₹{event.entryFee}
                          </span>
                        ) : (
                          <span className={`text-[8px] px-1 rounded font-semibold ${
                            isSelected ? "bg-black/15 text-[#121110]" : "bg-emerald-500/20 text-emerald-400"
                          }`}>
                            Free
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Instructions or Active Selection Hint */}
              <div className="relative z-10 text-[10px] text-[#A8A39B] text-center bg-[#191816]/85 backdrop-blur-sm py-1.5 rounded-lg border border-[#2e2c28]">
                {selectedPinEvent
                  ? "Tap event card below for details & RSVP"
                  : "Tap any pin on the map to inspect venue & attend"}
              </div>
            </div>

            {/* Selected Pin Bottom Card */}
            {selectedPinEvent && (
              <Card className="overflow-hidden border-[#FFC629]/40 bg-[#22201d] shadow-lg animate-in slide-in-from-bottom duration-200 space-y-3 rounded-xl">
                <div className="relative h-36 w-full bg-[#191816]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      selectedPinEvent.coverPhotoUrl ||
                      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800"
                    }
                    alt={selectedPinEvent.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                  <div className="absolute top-2 inset-x-2 flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white font-semibold border border-white/15 text-[10px]">
                      {selectedPinEvent.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {selectedPinEvent.requireLinkedin && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-600/85 backdrop-blur-md text-white font-semibold text-[9px] border border-blue-400/40">
                          {selectedPinEvent.isLinkedinMandatory ? "🔗 LinkedIn Req." : "🔗 LinkedIn"}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-md text-[#121110] font-bold text-[10px] shadow-sm ${
                        selectedPinEvent.isPaid && selectedPinEvent.entryFee > 0
                          ? "bg-[#FFC629]"
                          : "bg-emerald-400"
                      }`}>
                        {selectedPinEvent.isPaid && selectedPinEvent.entryFee > 0
                          ? `₹${selectedPinEvent.entryFee}`
                          : "Free"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReportModalEvent(selectedPinEvent)}
                        title="Report Event or Host"
                        className="p-1.5 rounded-md bg-black/65 text-[#C9C6C1] hover:text-rose-400 ml-1"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPinEvent(null)}
                        className="p-1.5 rounded-md bg-black/65 text-[#C9C6C1] hover:text-white ml-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="absolute bottom-2 inset-x-3 text-white">
                    <h3 className="font-bold text-base leading-snug drop-shadow">
                      {selectedPinEvent.title}
                    </h3>
                  </div>
                </div>

                <div className="p-3 pt-0 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#C9C6C1]">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-[#FFC629]" />
                      <span>
                        {new Date(selectedPinEvent.startDateTime).toLocaleDateString([], {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        •{" "}
                        {new Date(selectedPinEvent.startDateTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <span className="font-bold text-[#FFC629]">
                      {selectedPinEvent.isPaid && selectedPinEvent.entryFee > 0
                        ? `₹${selectedPinEvent.entryFee} Entry`
                        : "🟢 Free Entry"}
                    </span>
                  </div>

                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FFC629] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#F5F4F2] block">{selectedPinEvent.venue}</span>
                      {selectedPinEvent.googleMapsUrl && (
                        <a
                          href={selectedPinEvent.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#FFC629] hover:underline font-semibold mt-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span>Open in Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Event Highlights & Vibe Tags */}
                  {selectedPinEvent.fnbCoverIncluded && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {selectedPinEvent.fnbCoverIncluded.split("•").map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/30 text-[10px] font-semibold tracking-tight"
                        >
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {selectedPinEvent.requireLinkedin && (
                    <div className="flex items-center gap-1.5 text-[10px] text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-500/20">
                      <span>🔗</span>
                      <span>
                        {selectedPinEvent.isLinkedinMandatory
                          ? "LinkedIn Profile is MANDATORY to submit join request."
                          : "LinkedIn Profile requested by host."}
                      </span>
                    </div>
                  )}

                  {selectedPinEvent.isResidential && (
                    <div className="flex items-center gap-1.5 text-[10px] text-[#FFC629] bg-[#FFC629]/10 px-2 py-1 rounded-lg border border-[#FFC629]/20">
                      <Home className="w-3.5 h-3.5 shrink-0 text-[#FFC629]" />
                      <span>
                        Residential privacy enabled: exact flat/house revealed after RSVP approval.
                      </span>
                    </div>
                  )}

                  {selectedPinEvent.organizerLinkedin && (
                    <div className="flex items-center gap-2 pt-1 border-t border-[#2e2c28]">
                      <span className="text-[#A8A39B] text-[11px]">Host:</span>
                      <a
                        href={selectedPinEvent.organizerLinkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-400 hover:text-blue-300 text-[10px] font-semibold transition"
                      >
                        <span>View Host LinkedIn</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  )}

                  <p className="text-[#A8A39B] text-[11px] line-clamp-2">
                    {selectedPinEvent.description}
                  </p>

                  <div className="pt-1">
                    {selectedPinEvent.isOrganizer ? (
                      <button
                        type="button"
                        onClick={() => {
                          setManageModalEvent(selectedPinEvent);
                          loadManageAttendees(selectedPinEvent.id);
                        }}
                        className="w-full py-2.5 rounded-lg font-semibold text-xs text-[#F5F4F2] bg-[#2a2723] hover:bg-[#35322d] border border-[#3a3630] transition shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Users className="w-4 h-4 text-[#FFC629]" /> Manage Guest Requests 📋
                      </button>
                    ) : selectedPinEvent.myTicket ? (
                      <button
                        type="button"
                        onClick={() => setBookingModalEvent(selectedPinEvent)}
                        className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Ticket className="w-4 h-4" /> View Ticket Pass (QR) 🎟️
                      </button>
                    ) : selectedPinEvent.myAttendanceStatus === "APPROVED" ? (
                      <div className="w-full py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-semibold text-xs flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> You&apos;re Confirmed!
                      </div>
                    ) : selectedPinEvent.myAttendanceStatus === "REQUESTED" ? (
                      <div className="w-full py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[#FFC629] font-semibold text-xs flex items-center justify-center gap-1.5">
                        <Clock className="w-4 h-4" /> Request Submitted (Awaiting Approval)
                      </div>
                    ) : selectedPinEvent.seatsLeft === 0 ? (
                      <div className="w-full py-2 rounded-lg bg-[#191816] text-[#959088] font-semibold text-xs text-center border border-[#2e2c28]">
                        Event Full (Waitlist)
                      </div>
                    ) : selectedPinEvent.isPaid ? (
                      <button
                        type="button"
                        onClick={() => setBookingModalEvent(selectedPinEvent)}
                        className="w-full py-2.5 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Ticket className="w-4 h-4 text-[#121110]" />
                        Book Passes (From ₹{selectedPinEvent.femalePassPrice || 199}) 🎟️
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRequestModalEvent(selectedPinEvent);
                          setRequestLinkedinUrl("");
                          setRequestNote("");
                          setRequestError(null);
                        }}
                        className="w-full py-2.5 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm"
                      >
                        Request to Join 🎟️
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            )}
          </div>
        ) : (
          /* DETAILED LIST VIEW */
          events.map((event) => {
            const isConfirmed = event.myAttendanceStatus === "APPROVED";
            const isPending = event.myAttendanceStatus === "REQUESTED";
            const isFull = event.seatsLeft === 0;

            return (
              <Card
                key={event.id}
                className="overflow-hidden border-[#35322d] bg-[#22201d] hover:border-[#FFC629]/45 transition rounded-2xl shadow-md"
              >
                {/* Event Image Banner */}
                <div className="relative h-44 w-full bg-[#191816]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={event.coverPhotoUrl || "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800"}
                    alt={event.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between text-xs">
                    <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-white font-semibold border border-white/15">
                      {event.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {event.requireLinkedin && (
                        <span className="px-2.5 py-1 rounded-md bg-blue-600/85 backdrop-blur-md text-white font-semibold text-[11px] border border-blue-400/40 shadow-sm">
                          {event.isLinkedinMandatory ? "🔗 LinkedIn Req." : "🔗 LinkedIn"}
                        </span>
                      )}
                      <span className={`px-2.5 py-1 rounded-md text-[#121110] font-bold shadow-sm ${
                        event.isPaid
                          ? "bg-[#FFC629]"
                          : "bg-emerald-400"
                      }`}>
                        {event.isPaid ? `From ₹${event.femalePassPrice || 199}` : "Free Entry"}
                      </span>
                      {!event.isOrganizer && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportModalEvent(event);
                          }}
                          title="Report Event"
                          className="p-1.5 rounded-md bg-black/65 backdrop-blur-md text-[#C9C6C1] hover:text-rose-400 border border-white/15 cursor-pointer"
                        >
                          <Flag className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom Image Info */}
                  <div className="absolute bottom-3 inset-x-3 text-white">
                    <h3 className="font-bold text-lg leading-snug drop-shadow">
                      {event.title}
                    </h3>
                  </div>
                </div>

                {/* Details Body */}
                <div className="p-5 space-y-4">
                  <div className="space-y-2.5 text-xs text-[#C9C6C1]">
                    {/* Time */}
                    <div className="flex items-center gap-2 text-[#C9C6C1] font-medium">
                      <Calendar className="w-4 h-4 text-[#FFC629] shrink-0" />
                      <span>
                        {new Date(event.startDateTime).toLocaleDateString([], {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        •{" "}
                        {new Date(event.startDateTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {/* Venue & Location */}
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#FFC629] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-[#F5F4F2] block">{event.venue}</span>
                        {event.googleMapsUrl && (
                          <a
                            href={event.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#FFC629] hover:underline font-semibold mt-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span>Open in Google Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Event Highlights & Vibe Tags */}
                    {event.fnbCoverIncluded && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {event.fnbCoverIncluded.split("•").map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/30 text-[10px] font-semibold tracking-tight"
                          >
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* BookMyShow Pass Pricing Badges */}
                    {event.isPaid && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#FFC629]/15 text-[#FFC629] font-semibold text-[10px] border border-[#FFC629]/30">
                          Male Pass ₹{event.malePassPrice || 499}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-pink-500/15 text-pink-300 font-semibold text-[10px] border border-pink-500/30">
                          Female Pass ₹{event.femalePassPrice || 199}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 font-semibold text-[10px] border border-purple-500/30">
                          Couple Pass ₹{event.couplePassPrice || 799}
                        </span>
                      </div>
                    )}

                    {/* LinkedIn Requirement Notice */}
                    {event.requireLinkedin && (
                      <div className="flex items-center gap-1.5 text-[11px] text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-500/20">
                        <span>🔗</span>
                        <span>
                          {event.isLinkedinMandatory
                            ? "LinkedIn verification mandatory by host before approval."
                            : "LinkedIn profile requested by host."}
                        </span>
                      </div>
                    )}

                    {/* Residential Warning Notice */}
                    {event.isResidential && (
                      <div className="flex items-center gap-1.5 text-[10px] text-[#FFC629] bg-[#FFC629]/10 px-2 py-1 rounded-lg border border-[#FFC629]/20">
                        <Home className="w-3.5 h-3.5 shrink-0 text-[#FFC629]" />
                        <span>Residential privacy enabled: exact flat/house revealed after RSVP approval.</span>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-[#A8A39B] line-clamp-2 leading-relaxed">
                    {event.description}
                  </p>

                  {/* Organizer & Attendees Count */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#2e2c28] text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full overflow-hidden bg-[#191816] border border-[#35322d]">
                        <UserAvatar src={event.organizer.photoUrl} alt={event.organizer.name} />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[#A8A39B] text-[11px]">
                          Hosted by <span className="text-[#F5F4F2] font-semibold">{event.organizer.name}</span>
                        </span>
                        {event.organizerLinkedin && (
                          <a
                            href={event.organizerLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-400 hover:text-blue-300 text-[9px] font-semibold transition"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span>LinkedIn</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-[#A8A39B]">
                      <Users className="w-3.5 h-3.5 text-[#959088]" />
                      <span>{event.attendeeCount} / {event.capacity} Attending</span>
                    </div>
                  </div>

                  {/* Join Action Button */}
                  <div className="pt-1">
                    {event.isOrganizer ? (
                      <button
                        type="button"
                        onClick={() => {
                          setManageModalEvent(event);
                          loadManageAttendees(event.id);
                        }}
                        className="w-full py-2.5 rounded-lg font-semibold text-xs text-[#F5F4F2] bg-[#2a2723] hover:bg-[#35322d] border border-[#3a3630] transition shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Users className="w-4 h-4 text-[#FFC629]" /> Manage Guest Requests 📋
                      </button>
                    ) : event.myTicket ? (
                      <button
                        type="button"
                        onClick={() => setBookingModalEvent(event)}
                        className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Ticket className="w-4 h-4" /> View My Digital Pass (QR) 🎟️
                      </button>
                    ) : isConfirmed ? (
                      <div className="w-full py-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-semibold text-xs flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> You&apos;re Confirmed!
                      </div>
                    ) : isPending ? (
                      <div className="w-full py-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[#FFC629] font-semibold text-xs flex items-center justify-center gap-1.5">
                        <Clock className="w-4 h-4" /> Request Submitted (Awaiting Approval)
                      </div>
                    ) : isFull ? (
                      <div className="w-full py-2.5 rounded-lg bg-[#191816] text-[#959088] font-semibold text-xs text-center border border-[#2e2c28]">
                        Event Full (Waitlist)
                      </div>
                    ) : event.isPaid ? (
                      <button
                        type="button"
                        onClick={() => setBookingModalEvent(event)}
                        className="w-full py-3 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <Ticket className="w-4 h-4 text-[#121110]" />
                        Book Passes (From ₹{event.femalePassPrice || 199}) 🎟️
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRequestModalEvent(event);
                          setRequestLinkedinUrl("");
                          setRequestNote("");
                          setRequestError(null);
                        }}
                        className="w-full py-3 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm"
                      >
                        Request to Join 🎟️
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </main>

      {/* Join Request Modal */}
      {requestModalEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-[#2e2c28] p-6 space-y-4 shadow-2xl relative my-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#F5F4F2]">Request to Join</h2>
                <p className="text-xs text-[#A8A39B] line-clamp-1">{requestModalEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRequestModalEvent(null);
                  setRequestError(null);
                }}
                className="p-1.5 rounded-lg bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#22201d] border border-[#35322d] text-xs space-y-1">
              <div className="flex justify-between items-center text-[#C9C6C1]">
                <span>Host:</span>
                <span className="font-semibold text-[#F5F4F2]">{requestModalEvent.organizer.name}</span>
              </div>
              <div className="flex justify-between items-center text-[#C9C6C1]">
                <span>Entry:</span>
                <span className="font-bold text-[#FFC629]">
                  {requestModalEvent.isPaid && requestModalEvent.entryFee > 0
                    ? `₹${requestModalEvent.entryFee}`
                    : "Free"}
                </span>
              </div>
            </div>

            {requestError && (
              <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
                {requestError}
              </div>
            )}

            <form onSubmit={handleJoinRequestSubmit} className="space-y-3 text-xs">
              {requestModalEvent.requireLinkedin && (
                <div>
                  <label className="text-[#C9C6C1] block mb-1 font-medium">
                    LinkedIn Profile Link{" "}
                    {requestModalEvent.isLinkedinMandatory ? (
                      <span className="text-[#FFC629] font-semibold">* (Mandatory)</span>
                    ) : (
                      <span className="text-[#959088]">(Optional)</span>
                    )}
                  </label>
                  <input
                    type="url"
                    required={requestModalEvent.isLinkedinMandatory}
                    value={requestLinkedinUrl}
                    onChange={(e) => setRequestLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/yourname"
                    className="w-full px-3 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-blue-500 text-xs"
                  />
                  {requestModalEvent.isLinkedinMandatory && (
                    <p className="text-[10px] text-[#A8A39B] mt-1">
                      The host requires a valid LinkedIn profile before reviewing your request.
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="text-[#C9C6C1] block mb-1 font-medium">
                  Note to Host <span className="text-[#959088]">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Say hi or introduce yourself to the host..."
                  className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629] text-xs"
                />
              </div>

              {/* Attendee Offline Safety & Liability Waiver */}
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#22201d] border border-[#35322d] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requestSafetyAccepted}
                  onChange={(e) => {
                    setRequestSafetyAccepted(e.target.checked);
                    if (e.target.checked && requestError?.includes("Waiver")) {
                      setRequestError(null);
                    }
                  }}
                  className="mt-0.5 rounded border-[#4a453e] bg-[#141311] text-[#FFC629] focus:ring-amber-400 shrink-0"
                />
                <span className="text-[11px] text-[#A8A39B] leading-relaxed">
                  I am <strong>18+</strong>, accept the{" "}
                  <Link href="/safety" target="_blank" className="underline text-[#F5F4F2]">
                    Offline Meetup Safety Tips
                  </Link>{" "}
                  and{" "}
                  <Link href="/terms" target="_blank" className="underline text-[#F5F4F2]">
                    Event Liability Waiver
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmittingRequest || !requestSafetyAccepted}
                className="w-full py-3 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm disabled:opacity-50"
              >
                {isSubmittingRequest ? "Sending Request..." : "Submit Request to Host 🚀"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manage Requests Modal for Event Host */}
      {manageModalEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-[#2e2c28] p-5 sm:p-6 space-y-4 shadow-2xl relative my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-[#2e2c28]">
              <div>
                <h2 className="text-base font-bold text-[#F5F4F2] flex items-center gap-2">
                  <span>Guest List &amp; Requests</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/30 text-[10px] font-semibold">
                    Host Dashboard
                  </span>
                </h2>
                <p className="text-xs text-[#A8A39B] truncate max-w-[240px]">{manageModalEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setManageModalEvent(null)}
                className="p-1.5 rounded-lg bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 flex-1 pr-1">
              {/* Pending Requests Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-[#FFC629] uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FFC629]" /> Pending Requests ({managePendingAttendees.length})
                  </h3>
                </div>

                {manageLoading ? (
                  <div className="py-6 text-center text-xs text-[#959088]">Loading requests...</div>
                ) : managePendingAttendees.length === 0 ? (
                  <div className="py-4 px-3 rounded-xl bg-[#22201d] border border-[#35322d] text-center text-xs text-[#959088]">
                    No pending requests at this time.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {managePendingAttendees.map((applicant) => (
                      <div
                        key={applicant.id}
                        className="p-3 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#191816] border border-[#35322d] shrink-0">
                              <UserAvatar src={applicant.photoUrl} alt={applicant.name} />
                            </div>
                            <div>
                              <div className="font-bold text-[#F5F4F2] text-xs">{applicant.name}</div>
                              <div className="text-[11px] text-[#A8A39B]">
                                {applicant.age ? `${applicant.age} yrs` : ""} {applicant.city ? `• ${applicant.city}` : ""}
                              </div>
                            </div>
                          </div>
                        </div>

                        {applicant.linkedinUrl && (
                          <div>
                            <a
                              href={applicant.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-400 text-xs font-medium transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> View LinkedIn Profile
                            </a>
                          </div>
                        )}

                        {applicant.note && (
                          <div className="p-2 rounded-lg bg-[#141311] border border-[#2e2c28] text-[11px] text-[#C9C6C1] italic">
                            &quot;{applicant.note}&quot;
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-1 border-t border-[#2e2c28]">
                          <button
                            type="button"
                            disabled={reviewingAttendeeId === applicant.id}
                            onClick={() => handleReviewAttendee(manageModalEvent.id, applicant.id, "APPROVE")}
                            className="flex-1 py-1.5 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] transition flex items-center justify-center gap-1 disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Accept &amp; Confirm
                          </button>
                          <button
                            type="button"
                            disabled={reviewingAttendeeId === applicant.id}
                            onClick={() => handleReviewAttendee(manageModalEvent.id, applicant.id, "REJECT")}
                            className="py-1.5 px-3 rounded-lg font-medium text-xs text-[#A8A39B] bg-[#2a2723] hover:text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Confirmed Attendees Section */}
              <div>
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Check className="w-3.5 h-3.5" /> Confirmed Attendees ({manageApprovedAttendees.length} / {manageModalEvent.capacity})
                </h3>

                {manageApprovedAttendees.length === 0 ? (
                  <div className="py-3 px-3 rounded-xl bg-[#22201d] border border-[#35322d] text-center text-xs text-[#959088]">
                    No confirmed attendees yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {manageApprovedAttendees.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-[#22201d] border border-[#35322d] text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full overflow-hidden bg-[#191816] shrink-0">
                            <UserAvatar src={att.photoUrl} alt={att.name} />
                          </div>
                          <div>
                            <span className="font-semibold text-[#F5F4F2] block leading-tight">{att.name}</span>
                            <span className="text-[10px] text-[#A8A39B]">
                              {att.city || "Guest"}
                            </span>
                          </div>
                        </div>

                        {att.linkedinUrl && (
                          <a
                            href={att.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:underline flex items-center gap-1 text-[11px]"
                          >
                            LinkedIn <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Event Modal - Streamlined Minimalist UI */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-[#2e2c28] p-5 space-y-4 shadow-2xl relative my-6 text-xs text-[#F5F4F2]">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#2e2c28]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FFC629]/15 flex items-center justify-center text-[#FFC629]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#F5F4F2]">Host an Event</h2>
                  <p className="text-[10px] text-[#A8A39B]">Post mixers, speed dating & cafe parties</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              {/* 1. Title */}
              <div>
                <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px]">Event Name *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Saturday Rooftop Singles Mixer"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629] text-xs font-medium"
                />
              </div>

              {/* 2. Category & Date in 2 columns */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px]">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] focus:outline-none focus:border-[#FFC629] text-xs"
                  >
                    <option value="Cafe Mixer">Cafe Mixer</option>
                    <option value="Speed Dating">Speed Dating</option>
                    <option value="Pub & Nightlife">Pub & Nightlife</option>
                    <option value="Live Music & DJ">Live Music & DJ</option>
                    <option value="House Party">House Party</option>
                    <option value="Dinner & Drinks">Dinner & Drinks</option>
                    <option value="Standup Comedy">Standup Comedy</option>
                    <option value="Networking & Meetup">Networking & Meetup</option>
                  </select>
                </div>

                <div>
                  <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px]">Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    required
                    min={new Date().toISOString().slice(0, 16)}
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    style={{ colorScheme: "dark" }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] focus:outline-none focus:border-[#FFC629] text-[11px]"
                  />
                </div>
              </div>

              {/* 3. Venue / Cafe Name & Google Maps Link */}
              <div className="space-y-2.5">
                <div>
                  <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px]">Venue / Cafe Name *</label>
                  <input
                    type="text"
                    required
                    value={newVenue}
                    onChange={(e) => setNewVenue(e.target.value)}
                    placeholder="e.g. Ten Downing Street, The Rooftop Lounge..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629] text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px] flex items-center justify-between">
                    <span>Google Maps Link</span>
                    <span className="text-[10px] text-[#FFC629]">📍 Location URL</span>
                  </label>
                  <input
                    type="url"
                    value={newGoogleMapsUrl}
                    onChange={(e) => setNewGoogleMapsUrl(e.target.value)}
                    placeholder="e.g. https://maps.app.goo.gl/xyz or Google link"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629] text-xs"
                  />
                </div>
              </div>

              {/* 4. Ticket Pricing */}
              <div className="p-3 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#C9C6C1]">Ticket Type</span>
                  <div className="flex items-center bg-[#141311] p-0.5 rounded-lg border border-[#35322d]">
                    <button
                      type="button"
                      onClick={() => setNewIsPaid(false)}
                      className={`px-3 py-1 rounded-md font-bold text-[10px] transition ${
                        !newIsPaid ? "bg-emerald-500 text-black shadow-sm" : "text-[#A8A39B] hover:text-[#F5F4F2]"
                      }`}
                    >
                      Free RSVP
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewIsPaid(true)}
                      className={`px-3 py-1 rounded-md font-bold text-[10px] transition ${
                        newIsPaid ? "bg-[#FFC629] text-[#121110] shadow-sm" : "text-[#A8A39B] hover:text-[#F5F4F2]"
                      }`}
                    >
                      Paid Pass 🎟️
                    </button>
                  </div>
                </div>

                {newIsPaid && (
                  <div className="space-y-2.5 pt-1 animate-in fade-in">
                    <div>
                      <label className="text-[#A8A39B] block mb-1 text-[10px]">General / Base Pass Price (₹) *</label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-2 text-[#959088] font-bold text-xs">₹</span>
                        <input
                          type="number"
                          min="1"
                          value={newEntryFee}
                          onChange={(e) => {
                            setNewEntryFee(e.target.value);
                            setNewMalePassPrice(e.target.value);
                            setNewFemalePassPrice(Math.max(99, Math.round(Number(e.target.value || 299) * 0.5)).toString());
                            setNewCouplePassPrice(Math.round(Number(e.target.value || 299) * 1.6).toString());
                          }}
                          placeholder="299"
                          className="w-full pl-6 pr-2.5 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] font-mono text-xs focus:outline-none focus:border-[#FFC629]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#A8A39B] pt-0.5">
                      <span className="text-[#C9C6C1] font-semibold">Custom Pass Pricing (₹)</span>
                      <span className="text-emerald-400 font-semibold">Host gets 93% payout</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-pink-300 block mb-1 text-[10px] font-semibold">Female (₹)</label>
                        <input
                          type="number"
                          value={newFemalePassPrice}
                          onChange={(e) => setNewFemalePassPrice(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#141311] border border-pink-500/30 text-[#F5F4F2] font-mono text-xs focus:outline-none focus:border-pink-400"
                        />
                      </div>
                      <div>
                        <label className="text-[#FFC629] block mb-1 text-[10px] font-semibold">Male (₹)</label>
                        <input
                          type="number"
                          value={newMalePassPrice}
                          onChange={(e) => setNewMalePassPrice(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#141311] border border-[#FFC629]/30 text-[#F5F4F2] font-mono text-xs focus:outline-none focus:border-[#FFC629]"
                        />
                      </div>
                      <div>
                        <label className="text-purple-300 block mb-1 text-[10px] font-semibold">Couple (₹)</label>
                        <input
                          type="number"
                          value={newCouplePassPrice}
                          onChange={(e) => setNewCouplePassPrice(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#141311] border border-purple-500/30 text-[#F5F4F2] font-mono text-xs focus:outline-none focus:border-purple-400"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] text-[#A8A39B] bg-[#141311] px-2.5 py-1.5 rounded-lg border border-[#2e2c28]">
                      <span>💳</span>
                      <span>Passes booked via instant TMD UPI — settlements credited to host post-event.</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 5. What's Happening (Activity & Vibe Tags) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[#C9C6C1] font-semibold text-[11px] flex items-center gap-1.5">
                    <span>What&apos;s happening? (Event Highlights)</span>
                  </label>
                  <span className="text-[10px] text-[#A8A39B]">{selectedTags.length} selected</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_TAGS.map((tag) => {
                    const isSel = selectedTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer border ${
                          isSel
                            ? "bg-[#FFC629] text-[#121110] font-bold border-[#FFC629] shadow-sm"
                            : "bg-[#22201d] text-[#C9C6C1] border-[#35322d] hover:border-[#4a453e] hover:text-[#F5F4F2]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Event Description */}
              <div>
                <label className="text-[#C9C6C1] block mb-1 font-semibold text-[11px]">Event Description *</label>
                <textarea
                  required
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What's the vibe? Music playlist, dress code, icebreakers..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629] text-xs resize-none"
                />
              </div>

              {/* 7. Host Legal & Safety Responsibility Agreement */}
              <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#22201d] border border-[#FFC629]/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hostAgreementAccepted}
                  onChange={(e) => setHostAgreementAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-[#4a453e] bg-[#141311] text-[#FFC629] focus:ring-amber-400 shrink-0"
                />
                <span className="text-[11px] text-[#C9C6C1] leading-relaxed">
                  I agree to the{" "}
                  <Link href="/terms" target="_blank" className="underline text-[#FFC629] font-semibold">
                    Host Liability &amp; Indemnity Terms
                  </Link>{" "}
                  and warrant that this event complies with local laws, venue permissions, 18+ age verification, and{" "}
                  <Link href="/safety" target="_blank" className="underline text-[#FFC629] font-semibold">
                    TMD Safety Standards
                  </Link>
                  .
                </span>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || !hostAgreementAccepted}
                className="w-full py-3 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Publishing Event...</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#121110]" />
                    <span>Publish Event 🚀</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report Event / Host Modal */}
      {reportModalEvent && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-rose-500/35 p-6 space-y-4 shadow-2xl relative text-[#F5F4F2]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#F5F4F2] flex items-center gap-2">
                  <Flag className="w-4 h-4 text-rose-500" />
                  <span>Report Event / Host</span>
                </h3>
                <p className="text-[11px] text-[#A8A39B] truncate max-w-[230px]">
                  {reportModalEvent.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalEvent(null)}
                className="p-1.5 rounded-lg bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReportEventSubmit} className="space-y-3 text-xs">
              <div>
                <label className="text-[#C9C6C1] block mb-1 font-semibold">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs focus:outline-none focus:border-rose-400"
                >
                  <option value="Unsafe Venue / Suspicious Host">Unsafe Venue / Suspicious Host</option>
                  <option value="Fake Event or Ticket Scam">Fake Event or Ticket Scam</option>
                  <option value="Underage / Minor Safety Concern (CSAE)">Underage / Minor Safety Concern (CSAE)</option>
                  <option value="Harassment or Illegal Activity">Harassment or Illegal Activity</option>
                  <option value="Misleading Pricing or Location">Misleading Pricing or Location</option>
                </select>
              </div>

              <div>
                <label className="text-[#C9C6C1] block mb-1 font-semibold">Details (Optional)</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the safety concern..."
                  className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] placeholder-[#7c7770] text-xs focus:outline-none focus:border-rose-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingReport}
                className="w-full py-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition disabled:opacity-50"
              >
                {isSubmittingReport ? "Submitting Report..." : "Submit Safety Report"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIP PRO ₹99 Host Upgrade Prompt Modal */}
      {showHostUpgradePrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-[#FFC629]/35 p-6 space-y-4 shadow-2xl relative text-center text-[#F5F4F2]">
            <button
              type="button"
              onClick={() => setShowHostUpgradePrompt(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#22201d] text-[#A8A39B] hover:text-[#F5F4F2]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 mx-auto rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-center shadow-sm">
              <Sparkles className="w-7 h-7 text-[#FFC629]" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#FFC629] block">
                VIP PRO Exclusive
              </span>
              <h3 className="text-lg font-bold text-[#F5F4F2]">Host Your Own Events</h3>
              <p className="text-xs text-[#C9C6C1] leading-relaxed">
                Singles events host karne ke liye aapke paas <span className="text-[#FFC629] font-semibold">₹99 VIP PRO</span> plan hona zaroori hai. Naye log join koi bhi kar sakta hai!
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#22201d] border border-[#35322d] text-left text-[11px] text-[#C9C6C1] space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[#FFC629]">✓</span> Host cafe mixers, speed dating & activities
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#FFC629]">✓</span> Full attendee screening & approval control
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#FFC629]">✓</span> Gold VIP Verification Badge on your profile
              </div>
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <Link
                href="/plan"
                className="w-full py-3 rounded-lg font-bold text-xs text-[#121110] bg-[#FFC629] hover:bg-[#ffcf47] active:scale-95 transition shadow-sm flex items-center justify-center gap-2 text-center"
              >
                Upgrade to VIP PRO (₹99) →
              </Link>
              <button
                type="button"
                onClick={() => setShowHostUpgradePrompt(false)}
                className="w-full py-2 text-xs font-semibold text-[#A8A39B] hover:text-[#F5F4F2] transition"
              >
                Not Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BookMyShow Style Digital Pass & Ticketing Modal */}
      {bookingModalEvent && (
        <EventTicketBookingModal
          isOpen={Boolean(bookingModalEvent)}
          onClose={() => setBookingModalEvent(null)}
          event={bookingModalEvent}
          userProfile={{
            name: profile?.name,
            phone: user?.phone || undefined,
          }}
          onBookingComplete={() => {
            fetchEvents();
          }}
        />
      )}

      <BottomNav />
      </div>
    </div>
  );
}
