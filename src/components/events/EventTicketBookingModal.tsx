"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Ticket,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  Check,
  ChevronRight,
  Plus,
  Minus,
  QrCode,
  Download,
  Share2,
  Loader2,
  AlertCircle,
  Copy,
  ExternalLink,
  ArrowLeft,
} from "lucide-react";

export interface EventBookingItem {
  id: string;
  title: string;
  category: string;
  venue: string;
  address: string;
  startDateTime: string;
  endDateTime: string;
  coverPhotoUrl: string | null;
  seatsLeft: number;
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
    totalAmountInRupees?: number;
    checkedIn?: boolean;
  } | null;
}

interface EventTicketBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventBookingItem;
  userProfile?: {
    name?: string;
    phone?: string;
  };
  onBookingComplete?: () => void;
}

type PassType = "MALE_PASS" | "FEMALE_PASS" | "COUPLE_PASS" | "GENERAL_PASS";

export const EventTicketBookingModal: React.FC<EventTicketBookingModalProps> = ({
  isOpen,
  onClose,
  event,
  userProfile,
  onBookingComplete,
}) => {
  const [selectedPass, setSelectedPass] = useState<PassType>("MALE_PASS");
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedUpiApp, setSelectedUpiApp] = useState<"gpay" | "phonepe" | "paytm">("gpay");

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [confirmedTicket, setConfirmedTicket] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Direct Merchant UPI Payment Overlay
  const [showUpiModal, setShowUpiModal] = useState<boolean>(false);
  const [utrNumber, setUtrNumber] = useState<string>("");
  const [copiedVpa, setCopiedVpa] = useState<boolean>(false);
  const [safetyWaiverAccepted, setSafetyWaiverAccepted] = useState<boolean>(false);

  const MERCHANT_VPA = process.env.NEXT_PUBLIC_MERCHANT_UPI_ID || "8817958002@ybl";
  const MERCHANT_NAME = "The Match Date";

  const isMobile = () => {
    if (typeof window === "undefined") return false;
    return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);
  };

  useEffect(() => {
    if (event?.myTicket) {
      setConfirmedTicket({
        ticketCode: event.myTicket.ticketCode,
        ticketType: event.myTicket.ticketType,
        quantity: event.myTicket.quantity,
        attendeeName: userProfile?.name || "Guest",
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
          event.myTicket.ticketCode
        )}`,
      });
    } else {
      setConfirmedTicket(null);
    }
  }, [event, userProfile?.name]);

  if (!isOpen) return null;

  // Pass pricing options
  const passTiers = [
    {
      type: "MALE_PASS" as PassType,
      name: "Male Entry Pass",
      subtitle: "Single male entry",
      price: event.malePassPrice || 499,
      badge: "Popular",
    },
    {
      type: "FEMALE_PASS" as PassType,
      name: "Female Entry Pass",
      subtitle: "Single female entry",
      price: event.femalePassPrice || 199,
      badge: "Special 60% Off",
    },
    {
      type: "COUPLE_PASS" as PassType,
      name: "Couple / 2 Friends Pass",
      subtitle: "Entry for 2 people",
      price: event.couplePassPrice || 799,
      badge: "Best Value",
    },
    {
      type: "GENERAL_PASS" as PassType,
      name: "General Admission",
      subtitle: "Standard entry pass",
      price: event.generalPassPrice || 399,
      badge: null,
    },
  ];

  const currentPass = passTiers.find((p) => p.type === selectedPass) || passTiers[0];
  const baseTicketAmount = currentPass.price * quantity;
  const convenienceFee = event.convenienceFee || 39;
  const totalPayable = baseTicketAmount + convenienceFee;

  // 1. Trigger UPI App Intent & Open Confirmation Modal
  const handleProceedToPayment = () => {
    if (!safetyWaiverAccepted) {
      setErrorMessage("Please accept the Offline Meetup Safety & Liability Waiver before booking.");
      return;
    }
    setErrorMessage(null);
    const txnRef = `tmd_tkt_${Date.now()}`;
    const txnNote = `TMD Pass: ${event.title.slice(0, 25)}`;
    const baseUpiParams = `pa=${encodeURIComponent(MERCHANT_VPA)}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${totalPayable}&cu=INR&tn=${encodeURIComponent(txnNote)}&tr=${encodeURIComponent(txnRef)}`;

    if (isMobile()) {
      let appUrl = `upi://pay?${baseUpiParams}`;
      if (selectedUpiApp === "gpay") {
        appUrl = `tez://upi/pay?${baseUpiParams}`;
      } else if (selectedUpiApp === "phonepe") {
        appUrl = `phonepe://pay?${baseUpiParams}`;
      } else if (selectedUpiApp === "paytm") {
        appUrl = `paytmmp://pay?${baseUpiParams}`;
      }

      try {
        window.location.href = appUrl;
      } catch (e) {
        // Continue to overlay
      }
    }

    setShowUpiModal(true);
  };

  // 2. Finalize Booking & Generate Digital Ticket
  const executeBooking = async (utr?: string) => {
    if (totalPayable > 0) {
      const clean = (utr || "").trim();
      if (!clean || clean.length < 8) {
        setErrorMessage("Please enter your 12-digit UPI UTR / Reference Number from your payment app.");
        return;
      }
    }

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      const res = await fetch(`/api/events/${event.id}/book-ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketType: selectedPass,
          quantity,
          attendeeName: userProfile?.name || "Guest",
          attendeePhone: userProfile?.phone || "",
          paymentMethod: selectedUpiApp.toUpperCase(),
          utrNumber: utr || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to book ticket");
      }

      setShowUpiModal(false);
      setConfirmedTicket(data.ticket);
      if (onBookingComplete) onBookingComplete();
    } catch (err: any) {
      setErrorMessage(err.message || "Payment could not be processed");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 select-none animate-in fade-in">
      <div className="w-full sm:max-w-md h-[94vh] sm:h-auto sm:max-h-[92vh] bg-[#191816] text-[#F5F4F2] rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl relative border border-[#2e2c28]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#191816] flex items-center justify-between border-b border-[#2e2c28] sticky top-0 z-10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 text-[#FFC629] flex items-center justify-center">
              <Ticket className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F5F4F2] tracking-tight">Book Event Passes</h2>
              <p className="text-[10px] text-[#A8A39B]">Official TMD Ticketing</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#22201d] border border-[#35322d] hover:bg-[#2a2723] flex items-center justify-center text-[#A8A39B] hover:text-[#F5F4F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin">
          {/* CONFIRMED DIGITAL TICKET PASS VIEW */}
          {confirmedTicket ? (
            <div className="space-y-4 animate-in zoom-in-95">
              <div className="text-center space-y-1">
                {confirmedTicket.paymentStatus === "PENDING" ? (
                  <>
                    <span className="px-3 py-1 rounded-md text-[10px] font-bold bg-amber-500/15 text-[#FFC629] border border-amber-500/30 uppercase tracking-wider inline-block">
                      ⏳ Verification Pending
                    </span>
                    <h3 className="text-lg font-bold text-[#F5F4F2]">Payment Queued for Verification! ⏳</h3>
                    <p className="text-xs text-[#A8A39B]">
                      Your 12-digit UTR has been submitted. The organizer / TMD team will verify and activate your pass shortly.
                    </p>
                  </>
                ) : (
                  <>
                    <span className="px-3 py-1 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider inline-block">
                      ✓ Booking Confirmed
                    </span>
                    <h3 className="text-lg font-bold text-[#F5F4F2]">You're on the Guest List! 🎉</h3>
                    <p className="text-xs text-[#A8A39B]">
                      Show this QR pass at the cafe door for direct check-in.
                    </p>
                  </>
                )}
              </div>

              {/* Digital Golden Boarding Pass */}
              <div className="relative rounded-xl bg-[#22201d] border border-amber-500/35 p-5 shadow-lg overflow-hidden">
                {/* Decorative cutouts */}
                <div className="absolute top-1/2 -left-3 w-6 h-6 rounded-full bg-[#191816] border-r border-amber-500/30 -translate-y-1/2" />
                <div className="absolute top-1/2 -right-3 w-6 h-6 rounded-full bg-[#191816] border-l border-amber-500/30 -translate-y-1/2" />

                {/* Event Title & Category */}
                <div className="space-y-1 border-b border-dashed border-[#35322d] pb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#FFC629] uppercase tracking-wider">
                      {event.category}
                    </span>
                    <span className="text-[10px] font-mono text-[#A8A39B] font-semibold">
                      {confirmedTicket.ticketCode}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[#F5F4F2] leading-tight">{event.title}</h4>
                </div>

                {/* Venue & Date Details */}
                <div className="grid grid-cols-2 gap-3 py-3 border-b border-dashed border-[#35322d] text-xs">
                  <div>
                    <span className="text-[10px] text-[#959088] block uppercase font-semibold">When</span>
                    <span className="font-semibold text-[#E5E2DC]">
                      {formatDate(event.startDateTime)} • {formatTime(event.startDateTime)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#959088] block uppercase font-semibold">Where</span>
                    <span className="font-semibold text-[#E5E2DC] truncate block">{event.venue}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#959088] block uppercase font-semibold">Pass Type</span>
                    <span className="font-semibold text-[#FFC629]">
                      {confirmedTicket.quantity}x {confirmedTicket.ticketType.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#959088] block uppercase font-semibold">Guest Name</span>
                    <span className="font-semibold text-[#E5E2DC] truncate block">
                      {confirmedTicket.attendeeName}
                    </span>
                  </div>
                </div>

                {/* QR Code Section */}
                <div className="pt-4 flex flex-col items-center justify-center">
                  <div className="p-3 rounded-xl bg-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={confirmedTicket.qrCodeUrl}
                      alt="Ticket QR Code"
                      className="w-40 h-40"
                    />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#FFC629] mt-2 tracking-widest">
                    {confirmedTicket.ticketCode}
                  </span>
                  <p className="text-[10px] text-[#A8A39B] mt-0.5">Scan at door for instant entry</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-xs uppercase tracking-wider shadow-sm active:scale-95 transition"
                >
                  Done & View on Map ✨
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Event Mini Overview Card */}
              <div className="p-3.5 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-[#FFC629] text-[10px] font-bold uppercase">
                    {event.category}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    {event.seatsLeft} seats left
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#F5F4F2]">{event.title}</h3>

                <div className="space-y-1 text-xs text-[#A8A39B]">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FFC629]" />
                    <span>
                      {formatDate(event.startDateTime)} at {formatTime(event.startDateTime)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FFC629]" />
                    <span className="truncate">
                      {event.venue} — {event.address}
                    </span>
                  </div>
                </div>

                {event.fnbCoverIncluded && (
                  <div className="mt-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-[#FFC629] font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FFC629] shrink-0" />
                    <span>{event.fnbCoverIncluded}</span>
                  </div>
                )}
              </div>

              {/* Select Ticket Pass Section */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-[#A8A39B] uppercase tracking-wider px-1">
                  1. Select Pass Type
                </h4>

                <div className="space-y-2">
                  {passTiers.map((tier) => (
                    <div
                      key={tier.type}
                      onClick={() => setSelectedPass(tier.type)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        selectedPass === tier.type
                          ? "bg-[#242018] border-[#FFC629] shadow-sm ring-1 ring-[#FFC629]"
                          : "bg-[#22201d] border-[#35322d] hover:border-[#4a453e]"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#F5F4F2]">{tier.name}</span>
                          {tier.badge && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-400/15 text-[#FFC629] border border-amber-400/30">
                              {tier.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#A8A39B] block">{tier.subtitle}</span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#F5F4F2]">
                          ₹{tier.price}
                        </span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            selectedPass === tier.type
                              ? "border-[#FFC629] bg-[#FFC629]"
                              : "border-[#6e6a63] bg-[#141311]"
                          }`}
                        >
                          {selectedPass === tier.type && (
                            <div className="w-1.5 h-1.5 rounded-full bg-[#121110]" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="p-3.5 rounded-xl bg-[#22201d] border border-[#35322d] flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#F5F4F2] block">Number of Passes</span>
                  <span className="text-[10px] text-[#A8A39B]">Max 5 passes per booking</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-8 h-8 rounded-lg bg-[#2a2723] border border-[#3a3630] hover:bg-[#35322d] flex items-center justify-center text-[#F5F4F2] disabled:opacity-40"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono font-bold text-base text-[#F5F4F2] w-4 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(5, q + 1))}
                    disabled={quantity >= 5}
                    className="w-8 h-8 rounded-lg bg-[#2a2723] border border-[#3a3630] hover:bg-[#35322d] flex items-center justify-center text-[#F5F4F2] disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* UPI Payment Options */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#A8A39B] uppercase tracking-wider px-1">
                  2. Pay via UPI (Instant Confirmation)
                </h4>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUpiApp("gpay")}
                    className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition ${
                      selectedUpiApp === "gpay"
                        ? "bg-amber-500/15 border-[#FFC629]"
                        : "bg-[#22201d] border-[#35322d] hover:border-[#4a453e]"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#F5F4F2]">GPay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUpiApp("phonepe")}
                    className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition ${
                      selectedUpiApp === "phonepe"
                        ? "bg-amber-500/15 border-[#FFC629]"
                        : "bg-[#22201d] border-[#35322d] hover:border-[#4a453e]"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#F5F4F2]">PhonePe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUpiApp("paytm")}
                    className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition ${
                      selectedUpiApp === "paytm"
                        ? "bg-amber-500/15 border-[#FFC629]"
                        : "bg-[#22201d] border-[#35322d] hover:border-[#4a453e]"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#F5F4F2]">Paytm</span>
                  </button>
                </div>
              </div>

              {/* Price Breakdown Card */}
              <div className="p-3.5 rounded-xl bg-[#22201d] border border-[#35322d] space-y-2 text-xs">
                <div className="flex justify-between text-[#A8A39B]">
                  <span>
                    Ticket Price ({quantity}x {currentPass.name})
                  </span>
                  <span className="font-mono font-bold text-[#F5F4F2]">₹{baseTicketAmount}</span>
                </div>
                <div className="flex justify-between text-[#A8A39B]">
                  <span className="flex items-center gap-1">
                    <span>Convenience Fee (TMD)</span>
                  </span>
                  <span className="font-mono font-bold text-[#F5F4F2]">₹{convenienceFee}</span>
                </div>
                <div className="pt-2 border-t border-[#2e2c28] flex justify-between items-center text-sm font-bold text-[#F5F4F2]">
                  <span>Total Amount</span>
                  <span className="font-mono text-base font-bold text-[#FFC629]">
                    ₹{totalPayable}
                  </span>
                </div>
                <div className="pt-1 flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>100% Safe Payment • Instant Entry Pass Guarantee</span>
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Offline Event Safety & Liability Waiver */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#22201d] border border-[#35322d] cursor-pointer">
                <input
                  type="checkbox"
                  checked={safetyWaiverAccepted}
                  onChange={(e) => {
                    setSafetyWaiverAccepted(e.target.checked);
                    if (e.target.checked && errorMessage?.includes("Waiver")) {
                      setErrorMessage(null);
                    }
                  }}
                  className="mt-0.5 rounded border-[#4a453e] bg-[#141311] text-[#FFC629] focus:ring-amber-400 shrink-0"
                />
                <span className="text-[11px] text-[#A8A39B] leading-relaxed">
                  I am <strong>18+</strong>, agree to uphold TMD&apos;s offline{" "}
                  <a href="/safety" target="_blank" className="underline text-[#E5E2DC]">
                    Safety Guidelines
                  </a>
                  , and accept the{" "}
                  <a href="/terms" target="_blank" className="underline text-[#E5E2DC]">
                    Terms &amp; Event Liability Waiver
                  </a>{" "}
                  (including{" "}
                  <a href="/refund" target="_blank" className="underline text-[#E5E2DC]">
                    Refund Policy
                  </a>
                  ).
                </span>
              </label>
            </>
          )}
        </div>

        {/* Sticky Proceed Button */}
        {!confirmedTicket && (
          <div className="p-4 bg-[#191816] border-t border-[#2e2c28] shrink-0">
            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={isProcessing || event.seatsLeft <= 0 || !safetyWaiverAccepted}
              className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] active:scale-[0.99] text-[#121110] font-bold text-sm tracking-tight transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#121110]" />
                  <span>Processing Ticket Booking...</span>
                </>
              ) : (
                <span>
                  Book Now • ₹{totalPayable}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Direct Merchant UPI Payment Overlay */}
        {showUpiModal && (
          <div className="absolute inset-0 z-30 bg-[#191816] flex flex-col p-5 overflow-y-auto animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#2e2c28] shrink-0">
              <button
                type="button"
                onClick={() => setShowUpiModal(false)}
                className="flex items-center gap-1.5 text-xs text-[#A8A39B] hover:text-[#F5F4F2]"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <div className="text-right">
                <span className="text-[10px] text-[#A8A39B] block">Total Amount</span>
                <span className="font-mono text-base font-bold text-[#FFC629]">₹{totalPayable}</span>
              </div>
            </div>

            <div className="py-4 space-y-4 flex-1">
              <div className="text-center space-y-1">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#FFC629]/15 text-[#FFC629] border border-[#FFC629]/30">
                  TMD Official Merchant UPI
                </span>
                <h3 className="text-sm font-bold text-[#F5F4F2]">Complete Payment to Confirm Passes</h3>
                <p className="text-[11px] text-[#A8A39B]">{quantity}x {currentPass.name} • {event.title}</p>
              </div>

              {/* Dynamic QR Code */}
              <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl shadow-md max-w-[200px] mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                    `upi://pay?pa=${MERCHANT_VPA}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${totalPayable}&cu=INR&tn=${encodeURIComponent(`TMD Pass: ${event.title.slice(0, 20)}`)}`
                  )}`}
                  alt="TMD Event Pass UPI QR"
                  className="w-40 h-40 object-contain"
                />
                <span className="text-[10px] font-bold text-black pt-1">Scan with Any UPI App</span>
              </div>

              {/* Payee UPI ID with Copy button */}
              <div className="p-3 rounded-lg bg-[#22201d] border border-[#35322d] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#A8A39B] block">Payee UPI ID (TMD)</span>
                  <span className="font-mono text-xs font-bold text-[#F5F4F2]">{MERCHANT_VPA}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(MERCHANT_VPA);
                    setCopiedVpa(true);
                    setTimeout(() => setCopiedVpa(false), 2500);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFC629]/15 text-[#FFC629] hover:bg-[#FFC629]/25 text-xs font-semibold flex items-center gap-1 transition"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedVpa ? "Copied!" : "Copy"}</span>
                </button>
              </div>

              {/* 12-digit UTR Input */}
              <div>
                <label className="text-[11px] text-[#C9C6C1] block mb-1 font-semibold">
                  12-Digit UPI Ref / UTR Number{" "}
                  {totalPayable > 0 ? (
                    <span className="text-[#FFC629] font-bold">*Required</span>
                  ) : (
                    <span className="text-[#959088]">(Optional for Free Event)</span>
                  )}
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 4312XXXXXXXX (12 digits)"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] font-mono text-xs placeholder-[#7c7770] focus:outline-none focus:border-[#FFC629]"
                />
                <p className="text-[10px] text-[#A8A39B] mt-1">
                  Found in your GPay / PhonePe / Paytm transaction receipt after paying.
                </p>
              </div>

              {errorMessage && (
                <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  {errorMessage}
                </div>
              )}
            </div>

            <div className="pt-2 shrink-0">
              <button
                type="button"
                onClick={() => executeBooking(utrNumber)}
                disabled={isProcessing || (totalPayable > 0 && utrNumber.length < 8)}
                className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#121110]" />
                    <span>Submitting Pass...</span>
                  </>
                ) : (
                  <span>✓ Submit UTR &amp; Reserve Pass</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
