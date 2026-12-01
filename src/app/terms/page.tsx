"use client";

import React from "react";
import Link from "next/link";
import { Shield, CheckCircle, AlertTriangle } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Welcome to TMD — The Match Date (&ldquo;TMD&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;), operated as a digital matchmaking and singles event platform by Aakash Nag in India. By creating an account, accessing our website (tmd.dizitio.com), or using our Android application, you agree to be legally bound by these Terms of Service."
      icon={<Shield className="w-5 h-5" />}
    >
      {/* 1. Eligibility */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          1. Strict 18+ Age &amp; Eligibility Requirements
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          You must be at least <strong>18 years of age</strong> (and legally competent to contract under the Indian Contract Act, 1872) to create an account, access the discovery feed, chat, or attend TMD events. You warrant that you are not barred from using such services under Indian law and have never been convicted of a sexual offense, violent felony, or crime involving minors. Creating an account with a false date of birth constitutes a material breach resulting in immediate permanent termination and forfeiture of active passes.
        </p>
      </section>

      {/* 2. Statutory Intermediary Conduct & Prohibited Content (IT Rules 2021 & 2026 Amendments) */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          2. Prohibited Content &amp; Conduct (IT Rules 2021 / 2026 Compliance)
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          In accordance with Rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 (as amended in February 2026), you agree NOT to host, display, upload, modify, publish, transmit, store, update, or share any information that:
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-400 pl-2">
          <li>Belongs to another person without authorization, or infringes any patent, trademark, copyright, or proprietary rights.</li>
          <li>Is obscene, pornographic, paedophilic, invasive of another&apos;s bodily privacy, insulting or harassing on the basis of gender, racially/ethnically objectionable, or depicts <strong>Child Sexual Abuse Material (CSAM) or Exploitation (CSAE)</strong>.</li>
          <li>Constitutes <strong>non-consensual intimate imagery (NCII)</strong>, unauthorized screenshots/recordings of View-Once media, or morphed/deepfake sexual imagery.</li>
          <li>Contains deceptive or malicious <strong>Synthetically Generated Information (SGI) / Deepfakes</strong> impersonating another real individual, or fails to disclose AI-manipulated media.</li>
          <li>Promotes financial scams, romance scams, begging, soliciting loans/crypto investments, commercial escorting/prostitution, gambling, or money laundering.</li>
          <li>Threatens the unity, integrity, defence, security, or sovereignty of India, public order, or incites any cognizable offense.</li>
          <li>Contains software viruses, bots, scrapers, automated swipe scripts, or disrupts platform integrity.</li>
        </ul>
      </section>

      {/* 3. Annual Compliance Reminder & Moderation Rights (Rule 3(1)(c)) */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          3. Moderation, Takedown Timelines &amp; Account Termination
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Pursuant to Rule 3(1)(c) of the IT Rules, non-compliance with these Terms, our{" "}
          <Link href="/privacy" className="text-[#FFC629] underline">Privacy Policy</Link>,{" "}
          <Link href="/community-guidelines" className="text-[#FFC629] underline">Community Guidelines</Link>, or{" "}
          <Link href="/child-safety" className="text-[#FFC629] underline">Child Safety Standards</Link>{" "}
          entitles TMD to immediately terminate your access, remove infringing content without prior notice, and report illegal activity to law enforcement (CERT-In / Cybercrime / NCMEC).
        </p>
        <p className="text-xs text-zinc-400 leading-relaxed">
          We honor mandatory takedown windows: within <strong>2 hours</strong> for NCII/nudity/deepfake impersonation complaints, within <strong>3 hours</strong> for court/government orders, and within <strong>15 days</strong> for general grievances.
        </p>
      </section>

      {/* 4. Virtual Items, Subscriptions & Billing */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          4. Paid Plans, Virtual Entitlements &amp; Billing
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD offers optional paid membership passes (<strong>Starter ₹29 / 7 Days</strong>, <strong>TMD Gold ₹49 / 15 Days</strong>, <strong>VIP PRO ₹99 / 30 Days</strong>). All prices displayed in INR are inclusive of applicable taxes unless stated otherwise.
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><strong>Virtual Items License:</strong> Paid plans and in-app entitlements (Unlimited Likes, Rewinds, City Passport, Event Hosting privileges) are limited, revocable, non-transferable licenses — not personal property or stored cash value — and cannot be sold, bartered, or redeemed for money.</li>
          <li><strong>No Auto-Renewal Traps:</strong> Current TMD membership passes are one-time fixed-duration passes. Any future store-managed or UPI Autopay plan may be cancelled anytime via Google Play Store or your UPI app prior to renewal.</li>
          <li><strong>Forfeiture on Ban:</strong> Accounts terminated for violating Safety, 18+, or Community Guidelines forfeit remaining subscription days or passes without refund. See our <Link href="/refund" className="text-[#FFC629] underline">Refund &amp; Cancellation Policy</Link>.</li>
        </ul>
      </section>

      {/* 5. Offline Events Marketplace, Section 79 Scope & Liability Waiver */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          5. Offline Singles Events, Host Duties &amp; Assumption of Risk
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD acts as an intermediary under Section 79 of the IT Act, 2000 for user-generated profiles and chats. For offline singles mixers or ticketed meetups hosted on TMD Map:
        </p>
        <div className="space-y-2 text-xs text-zinc-300 bg-white/5 border border-white/10 p-4 rounded-2xl">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#FFC629] shrink-0 mt-0.5" />
            <span>
              <strong>Assumption of Risk &amp; Release:</strong> You voluntarily assume all risks of meeting strangers offline. To the fullest extent permitted under Indian law, TMD and its operator shall not be liable for personal disputes, loss of property, emotional distress, or conduct of independent hosts/attendees (except where non-excludable liability arises under the Consumer Protection Act, 2019 or criminal law).
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Event Host Obligations:</strong> Hosts (VIP PRO members) warrant that venue permissions, local police/fire/excise laws, and attendee safety are strictly respected, and agree to indemnify TMD against third-party claims arising from host negligence.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Pass Settlement &amp; Refunds:</strong> 100% of pass fees route through official TMD payment channels. Hosts receive <strong>93% net payout</strong> post-event verification (TMD retains 7% platform fee + gateway/convenience fee). Cancelled events receive 100% attendee refund.
            </span>
          </div>
        </div>
      </section>

      {/* 6. Intellectual Property & Law Enforcement */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          6. Intellectual Property &amp; Law Enforcement Requests
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          You retain ownership of your original photos and bio, granting TMD a worldwide, non-exclusive, royalty-free license solely to display and moderate your profile within the app. To submit copyright takedown notices or official law enforcement orders (72-hour compliance window), contact our Nodal / Grievance Desk via{" "}
          <Link href="/contact" className="text-[#FFC629] underline">Grievance &amp; Contact</Link>.
        </p>
      </section>

      {/* 7. Governing Law & Grievance Contact */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          7. Governing Law &amp; Jurisdiction
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          These Terms are governed by the laws of the Republic of India. Any disputes shall be subject to the exclusive jurisdiction of competent courts in Madhya Pradesh, India.
        </p>
        <div className="pt-2 text-xs text-zinc-400 space-y-1">
          <p className="font-bold text-white">Resident Grievance Officer:</p>
          <p>Name: Aakash Nag</p>
          <p>
            Email:{" "}
            <a href="mailto:support@tmd.dizitio.com" className="text-[#FFC629] underline">
              support@tmd.dizitio.com
            </a>{" "}
            |{" "}
            <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline">
              privacy@tmd.dizitio.com
            </a>
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
