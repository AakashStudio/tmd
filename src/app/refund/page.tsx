"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, CheckCircle, ShieldAlert, CreditCard, Mail } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund & Cancellation Policy"
      subtitle="At TMD — The Match Date (operated by Aakash Nag, India), we are committed to transparent pricing, zero dark-pattern cancellation rules, and clear refund guarantees in accordance with the Consumer Protection (E-Commerce) Rules, 2020."
      icon={<RefreshCw className="w-5 h-5" />}
    >
      {/* 1. VIP Memberships & Digital Entitlements */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#FFC629]" />
          <span>1. VIP Memberships, Pricing &amp; Digital Entitlements</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          All TMD plans are displayed upfront in Indian Rupees (INR) inclusive of applicable taxes, with no hidden charges or drip pricing. Country of Origin of Service: <strong>India</strong>.
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><strong>Starter (₹29 / 7 Days):</strong> Unlimited Likes, see first 10 admirers, join events.</li>
          <li><strong>TMD Gold (₹49 / 15 Days):</strong> Unlimited Likes, Unlimited Rewinds, City Passport, Ad-free, join events.</li>
          <li><strong>VIP PRO (₹99 / 30 Days):</strong> All Gold perks + Event Hosting privileges, VIP Host badge, priority review.</li>
        </ul>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Current TMD membership passes are <strong>one-time fixed-validity passes</strong> with no surprise auto-renewals. Because digital benefits activate immediately upon payment confirmation, membership fees are non-refundable once activated and consumed.
        </p>
        <p className="text-xs text-zinc-400 leading-relaxed">
          <em>Exceptions &amp; Technical Errors:</em> If an accidental duplicate charge occurs or payment is debited without plan activation due to a gateway error, TMD initiates a <strong>100% full refund</strong> upon verification.
        </p>
      </section>

      {/* 2. Google Play Store vs Web Billing */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          2. Google Play Store vs. Web Purchases &amp; Account Deletion
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          For purchases completed via Google Play Billing (or Google Play User Choice Billing) inside the Android APK, refund requests and any recurring subscription cancellations are also governed by Google Play Store policies and can be managed directly in Google Play Account Settings. Uninstalling the app or deleting your TMD account does not automatically cancel an external Play Store/UPI Autopay mandate if enrolled — please cancel active external mandates directly in Google Play or your UPI app.
        </p>
      </section>

      {/* 3. Event Ticket Cancellation & Refunds */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>3. Event Pass Cancellations &amp; Host Guarantees</span>
        </h2>
        <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <strong className="text-white block">Event Cancellation by Host or TMD Safety Ops:</strong>
            <p className="text-zinc-400">
              If an event is cancelled by the organizer or by TMD Safety Operations, all pass holders receive an automatic <strong>100% full refund</strong> directly to their original payment source (UPI, card, or net banking).
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <strong className="text-white block">Attendee Ticket Cancellation:</strong>
            <p className="text-zinc-400">
              Attendees may request cancellation at least <strong>24 hours prior</strong> to the event start time by emailing{" "}
              <a href="mailto:support@tmd.dizitio.com" className="text-[#FFC629] underline">
                support@tmd.dizitio.com
              </a>{" "}
              with their Ticket Code. Approved cancellations are refunded minus payment gateway convenience fees.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Refund Processing Timeline */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#FFC629]" />
          <span>4. Refund Processing Timeline</span>
        </h2>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><strong>UPI Transactions:</strong> 24 to 48 hours after refund approval.</li>
          <li><strong>Credit / Debit Cards &amp; Net Banking:</strong> 5 to 7 business days depending on your issuing bank.</li>
        </ul>
      </section>

      {/* 5. Contact */}
      <section className="pt-2 border-t border-white/10 space-y-1.5 text-xs text-zinc-400">
        <div className="flex items-center gap-2 text-white font-bold">
          <Mail className="w-4 h-4 text-[#FFC629]" />
          <span>How to Request a Refund or Cancellation:</span>
        </div>
        <p>
          Email your Order ID / Transaction UTR and registered phone number to{" "}
          <a href="mailto:support@tmd.dizitio.com" className="text-[#FFC629] underline font-bold">
            support@tmd.dizitio.com
          </a>
          . See{" "}
          <Link href="/contact" className="text-[#FFC629] underline">
            Grievance &amp; Support SLA
          </Link>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
