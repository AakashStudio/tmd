"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, CheckCircle, ShieldAlert, CreditCard, Mail } from "lucide-react";

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#08080b] text-white flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-2xl bg-[#0c0c10] border border-white/10 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold text-[#FFC629] hover:text-[#F59E0B] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to TMD
          </Link>
          <span className="text-[11px] text-zinc-500 font-mono">Last updated: November 2026</span>
        </div>

        <div className="space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC629]/15 border border-[#FFC629]/30 flex items-center justify-center text-[#FFC629]">
            <RefreshCw className="w-5 h-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            At TMD — The Match Date (&ldquo;TMD&rdquo;), we are committed to providing a transparent, fair, and reliable experience for all users. This Refund &amp; Cancellation Policy details how refunds, event cancellations, and digital subscription terms operate on our platform.
          </p>
        </div>

        {/* 1. VIP Memberships & Digital Entitlements */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#FFC629]" />
            <span>1. VIP Memberships &amp; Digital Subscriptions</span>
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            TMD offers instant digital upgrades including:
          </p>
          <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
            <li><strong>Starter (₹29 / 7 Days):</strong> Unlimited Likes &amp; see first 10 likes.</li>
            <li><strong>TMD Gold (₹49 / 15 Days):</strong> Unlimited city passport &amp; profile boost.</li>
            <li><strong>VIP PRO (₹99 / 30 Days):</strong> Event hosting, VIP badge &amp; priority review.</li>
          </ul>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Because digital entitlements and VIP features are provisioned immediately upon transaction confirmation by the payment gateway, membership fees are non-refundable once consumed or activated.
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed">
            <em>Exceptions:</em> If an accidental double-charge occurs or a payment is debited without the membership being activated due to a technical error, TMD will initiate a 100% full refund upon verification.
          </p>
        </section>

        {/* 2. Event Ticket Cancellation & Refunds */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>2. Event Pass Cancellations &amp; Host Guarantees</span>
          </h2>
          <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <strong className="text-white block">Event Cancellation by Host or Platform:</strong>
              <p className="text-zinc-400">
                If an event is cancelled by the organizer or flagged/cancelled by TMD safety operations, all ticket holders will receive an automatic <strong>100% full refund</strong> directly to their original payment mode (UPI, card, or net banking).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <strong className="text-white block">Attendee Cancellation:</strong>
              <p className="text-zinc-400">
                Attendees may request ticket cancellation up to 24 hours prior to the scheduled event start time by writing to support. Approved cancellations are refunded back to the source account minus standard payment gateway processing fees.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Refund Processing Timeline */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FFC629]" />
            <span>3. Refund Processing Timeline</span>
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Once a refund is approved by TMD:
          </p>
          <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
            <li><strong>UPI Transactions:</strong> Typically reflected within 24 to 48 hours.</li>
            <li><strong>Credit / Debit Cards &amp; Net Banking:</strong> 5 to 7 business days depending on the issuing bank&apos;s processing cycle.</li>
          </ul>
        </section>

        {/* 4. Contact & Support */}
        <section className="pt-4 border-t border-white/10 space-y-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2 text-white font-bold">
            <Mail className="w-4 h-4 text-[#FFC629]" />
            <span>How to Request a Refund:</span>
          </div>
          <p>
            Email your payment transaction ID (UTR / Order ID) and registered phone number to:
          </p>
          <p>
            Email: <a href="mailto:support@tmd.dizitio.com" className="text-[#FFC629] underline font-bold">support@tmd.dizitio.com</a>
          </p>
          <p className="text-[11px] text-zinc-500">
            Our finance and dispute resolution desk operates Monday through Saturday, 10:00 AM to 7:00 PM IST.
          </p>
        </section>
      </div>
    </div>
  );
}
