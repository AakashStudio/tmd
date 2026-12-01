"use client";

import React from "react";
import Link from "next/link";
import { HeartHandshake, ShieldCheck, AlertOctagon, Ban } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function CommunityGuidelinesPage() {
  return (
    <LegalPageShell
      title="Community Guidelines"
      subtitle="TMD — The Match Date is built on genuine, respectful, real-world connections among consenting adults (18+). These house rules apply across profiles, swipes, chats, voice notes, and offline singles events."
      icon={<HeartHandshake className="w-5 h-5" />}
    >
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>1. Be Authentic &amp; Real</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Use your real photos, accurate age (18+), and honest voice bio. Catfishing, impersonation, stolen celebrity/stranger photos, deceptive AI deepfakes, bots, and duplicate fake accounts are strictly prohibited. Complete Face Verification to earn the official Verified Badge.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          2. Mutual Consent, Respect &amp; Zero Harassment
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          If someone does not match with you, unmatches you, or says no — respect their boundary immediately. We have zero tolerance for:
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li>Sexual harassment, unsolicited explicit messages/media, or non-consensual nudity (NCII).</li>
          <li>Hate speech, casteism, racism, religious slurs, body-shaming, homophobia, or threats of violence.</li>
          <li>Stalking, doxxing (publishing private phone numbers, addresses, or workplace details), or taking screenshots/recordings of View-Once media.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-400" />
          <span>3. Romance Scams, Financial Solicitation &amp; Commercial Promotion</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD is strictly for genuine dating and social meetups. You may <strong>NOT</strong> ask matches for money, loans, UPI transfers, gift cards, crypto/stock investments, charitable donations, or fabricate medical/travel emergencies. Promoting prostitution, escorting, sugar dating, OnlyFans/paid adult links, or MLM/commercial spam results in an instant permanent ban.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          4. Offline Singles Events &amp; Meetup Etiquette
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          When attending or hosting an event via TMD Map: honor host capacity and dress/entry rules, behave respectfully toward hosts, cafe/venue staff, and guests, never pressure anyone into drinking or leaving together, and follow all local laws. Hosts must provide truthful venue details and safe environments.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-amber-400" />
          <span>5. Enforcement &amp; Reporting</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Violations lead to immediate content removal, temporary suspension, or permanent ban without refund. If you witness unsafe behavior, tap <strong>Block</strong> or <strong>Report</strong> directly on the user&apos;s profile, chat, or event card, or contact{" "}
          <Link href="/contact" className="text-[#FFC629] underline">Grievance &amp; Safety Support</Link>. For minor/CSAE safety rules, review our{" "}
          <Link href="/child-safety" className="text-[#FFC629] underline">Child Safety Standards</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
