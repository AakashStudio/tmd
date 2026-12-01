"use client";

import React from "react";
import Link from "next/link";
import { Shield, MapPin, PhoneCall, Lock, AlertTriangle } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function SafetyTipsPage() {
  return (
    <LegalPageShell
      title="Dating & Offline Event Safety Tips"
      subtitle="Meeting new people is exciting — always put your personal, financial, and physical safety first. Follow these practical precautions both inside TMD and when attending offline singles dates or events."
      icon={<Shield className="w-5 h-5" />}
    >
      {/* 1. Online & Chat Safety */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Lock className="w-4 h-4" />
          <span>1. Protecting Yourself Online</span>
        </h2>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-300 pl-2">
          <li><strong>Never Send Money or Financial Info:</strong> Never transfer money via UPI, bank transfer, crypto, or share OTPs/Aadhaar/PAN with anyone you meet on a dating app — no matter how urgent their story sounds. Report romance scammers immediately.</li>
          <li><strong>Guard Your Personal Details:</strong> Do not share your home address, exact workplace, or personal financial details early on.</li>
          <li><strong>Stay on TMD Chat Initially:</strong> Keep early conversations on TMD so our safety reporting, View-Once burn, and block tools protect you.</li>
          <li><strong>Look for the Verified Badge:</strong> Prefer Verified profiles and report suspicious profiles right from the profile sheet or chat header.</li>
        </ul>
      </section>

      {/* 2. Offline Meetup & Event Safety */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          <span>2. Meeting In Person &amp; Singles Events</span>
        </h2>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-300 pl-2">
          <li><strong>Meet in Busy Public Places:</strong> For first dates and mixers, choose well-lit, populated cafes, restaurants, or public venues — avoid isolated locations or private residences with someone you have just met.</li>
          <li><strong>Inform a Friend or Family Member:</strong> Share the venue, time, host/match details, and live phone location with someone you trust before heading out.</li>
          <li><strong>Control Your Own Transportation:</strong> Arrange your own cab/ride to and from the venue so you can leave freely whenever you choose.</li>
          <li><strong>Watch Your Food &amp; Drinks:</strong> Never leave drinks or personal belongings unattended, and know your limits.</li>
          <li><strong>Residential Events Note:</strong> Even though TMD masks exact flat/house numbers until host approval, exercise extra caution before attending private gatherings and leave immediately if you feel uncomfortable.</li>
        </ul>
      </section>

      {/* 3. Consent & Physical Boundaries */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>3. Consent &amp; Zero Tolerance</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          All interactions must be consensual. You have the right to end a conversation, leave a date, or exit an event at any moment. Any harassment, stalking, or non-consensual contact should be reported both to TMD moderation and local authorities.
        </p>
      </section>

      {/* 4. India Emergency Helplines */}
      <section className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 space-y-2 text-xs">
        <h2 className="text-sm font-extrabold text-rose-300 flex items-center gap-2">
          <PhoneCall className="w-4 h-4" />
          <span>4. India Emergency &amp; Support Helplines</span>
        </h2>
        <ul className="space-y-1 text-zinc-300">
          <li>• <strong>National Emergency (Police / Ambulance):</strong> <span className="font-bold text-white">112</span></li>
          <li>• <strong>Women Helpline (All India):</strong> <span className="font-bold text-white">1091</span> / <span className="font-bold text-white">181</span></li>
          <li>• <strong>Cyber Crime &amp; Online Fraud Helpline:</strong> <span className="font-bold text-white">1930</span> or{" "}
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="text-[#FFC629] underline">
              cybercrime.gov.in
            </a>
          </li>
          <li>• <strong>TMD Grievance &amp; Emergency Safety Desk:</strong>{" "}
            <Link href="/contact" className="text-[#FFC629] underline font-bold">
              Contact &amp; Report Here
            </Link>
          </li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
