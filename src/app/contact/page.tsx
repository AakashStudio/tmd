"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, Clock, ShieldCheck, HelpCircle, Scale } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function ContactUsPage() {
  return (
    <LegalPageShell
      title="Contact Us & India Statutory Disclosures"
      subtitle="Official Customer Support, Resident Grievance Officer, Child Safety Contact, and Law Enforcement Nodal Desk for TMD — The Match Date, published in compliance with Indian IT Rules, 2021 (and 2026 Amendments), DPDP Act, 2023, and Consumer Protection (E-Commerce) Rules, 2020."
      icon={<HelpCircle className="w-5 h-5" />}
    >
      {/* Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 space-y-2">
          <div className="flex items-center gap-2 text-[#FFC629]">
            <Mail className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Customer Support &amp; Refunds</span>
          </div>
          <p className="text-xs text-zinc-300">
            For membership queries, event ticket cancellations, or technical assistance:
          </p>
          <a
            href="mailto:support@tmd.dizitio.com"
            className="text-xs font-bold text-amber-400 underline block"
          >
            support@tmd.dizitio.com
          </a>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 space-y-2">
          <div className="flex items-center gap-2 text-[#FFC629]">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Grievance, Privacy &amp; Child Safety</span>
          </div>
          <p className="text-xs text-zinc-300">
            Resident Grievance Officer, DPDP Data Rights, CSAM/NCII Escalations &amp; Law Enforcement Nodal Contact:
          </p>
          <a
            href="mailto:privacy@tmd.dizitio.com"
            className="text-xs font-bold text-amber-400 underline block"
          >
            privacy@tmd.dizitio.com
          </a>
        </div>
      </div>

      {/* Statutory Resident Grievance Officer Details */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-[#FFC629] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#FFC629]" />
          <span>Resident Grievance &amp; Nodal Officer Details (India)</span>
        </h2>
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5 text-xs text-zinc-300">
          <p className="font-bold text-white">TMD — The Match Date</p>
          <p className="text-zinc-300">
            <strong>Operator / Proprietor:</strong> Aakash Nag (Unregistered Individual Venture / Pre-Incorporation Brand)
          </p>
          <p className="text-zinc-300">
            <strong>Resident Grievance &amp; Child Safety Officer:</strong> Aakash Nag
          </p>
          <p className="text-zinc-400">
            <strong>Physical Correspondence Address:</strong> [Registered Street Address &amp; PIN Code — To be updated prior to Play Store release], Madhya Pradesh, India
          </p>
          <p className="text-zinc-400">
            <strong>Country of Origin:</strong> India •{" "}
            <a href="https://tmd.dizitio.com" className="text-[#FFC629] underline">
              https://tmd.dizitio.com
            </a>
          </p>
        </div>
      </section>

      {/* Mandatory IT Rules 2021 & 2026 Amendment SLAs */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold text-[#FFC629] flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#FFC629]" />
          <span>Mandatory Statutory Response &amp; Takedown SLAs</span>
        </h2>
        <div className="space-y-2 text-xs text-zinc-300 bg-zinc-900/50 border border-white/10 p-4 rounded-2xl">
          <p>• <strong>2 Hours (Emergency Takedown):</strong> Complaints concerning non-consensual intimate imagery (NCII), explicit nudity, sexual deepfakes, or malicious morphed impersonation.</p>
          <p>• <strong>3 Hours (Legal / Govt Orders):</strong> Unlawful content flagged via court order or authorized government agency notification.</p>
          <p>• <strong>24 Hours (Acknowledgment):</strong> All user safety, privacy, and consumer grievances acknowledged within 24 hours.</p>
          <p>• <strong>72 Hours (Law Enforcement):</strong> Technical information and lawful assistance to authorized Indian government/law enforcement agencies.</p>
          <p>• <strong>15 Days (Final Disposal):</strong> Complete grievance resolution within 15 days from receipt (up to 30 days under Consumer Protection Rules).</p>
        </div>
      </section>

      {/* Operating Hours */}
      <section className="space-y-2">
        <h2 className="text-sm font-extrabold text-[#FFC629] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#FFC629]" />
          <span>Support Operating Hours</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Customer support desk operates <strong>Monday to Saturday, 10:00 AM – 7:00 PM IST</strong>. Emergency safety, CSAM, and NCII takedown escalations sent to{" "}
          <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline">privacy@tmd.dizitio.com</a>{" "}
          are prioritized 24×7. Need to delete your data? Visit{" "}
          <Link href="/delete-account" className="text-[#FFC629] underline font-semibold">
            Delete Account
          </Link>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
