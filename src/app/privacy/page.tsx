"use client";

import React from "react";
import Link from "next/link";
import { Lock, ShieldCheck, EyeOff, MapPin, Database, UserCheck } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="Your privacy is foundational to TMD — The Match Date, operated as an individual Data Fiduciary by Aakash Nag in India. This Policy complies with the Digital Personal Data Protection (DPDP) Act, 2023, DPDP Rules, 2025, and IT Rules, 2021 (as amended in 2026)."
      icon={<Lock className="w-5 h-5" />}
    >
      {/* 1. Categories of Data Collected */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Database className="w-4 h-4" />
          <span>1. Personal Data We Collect &amp; Specific Purpose</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          We collect only personal data that is explicitly consented to and strictly necessary to provide matchmaking, safety verification, and singles event features:
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-400 pl-2">
          <li><strong>Account &amp; Authentication Data:</strong> Mobile phone number, email address, and Google OAuth basic profile identifiers used strictly for OTP login and account security.</li>
          <li><strong>Profile &amp; Preference Data:</strong> Display name, Date of Birth (strictly for 18+ age gating), gender, dating preference (&ldquo;Interested In&rdquo;), city/state, bio, profession, education, height, interests, languages, and relationship intentions.</li>
          <li><strong>Photos &amp; Audio Voice Notes:</strong> Up to 6 uploaded profile images and optional audio voice intros stored to display on your discovery profile.</li>
          <li><strong>Face Verification Scans (Biometric / Liveness Data):</strong> Optional 3-second selfie/video capture submitted solely to verify profile authenticity and grant the Verified Badge.</li>
          <li><strong>Location &amp; Geocoding Data:</strong> City/state selection and optional device GPS coordinates (only when permitted) to show local singles and nearby events.</li>
          <li><strong>Messages &amp; View-Once Media:</strong> Encrypted chat text and ephemeral View-Once photos/audio strictly shared with matched recipients.</li>
          <li><strong>Payments &amp; Event Passes:</strong> Razorpay Order/Payment IDs, UPI UTR numbers, GST state, and QR pass records (TMD never stores raw card numbers or UPI PINs).</li>
        </ul>
      </section>

      {/* 2. Third-Party Processors & External APIs */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          2. Third-Party Service Providers &amp; Data Sharing
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          We never sell or rent your personal data to data brokers or advertisers. We share limited necessary data only with trusted technical processors:
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><strong>Razorpay Software Pvt. Ltd. &amp; Google Play Billing:</strong> To securely process membership and ticket payments.</li>
          <li><strong>Google OAuth:</strong> When you choose &ldquo;Continue with Google&rdquo; for sign-in.</li>
          <li><strong>BigDataCloud &amp; OpenStreetMap Nominatim:</strong> Temporary GPS latitude/longitude coordinates sent solely to convert coordinates into human-readable City/State names.</li>
          <li><strong>QR Code Generation &amp; Transactional Email/Push:</strong> Ticket codes and push endpoints to deliver digital event passes and match alerts.</li>
          <li><strong>Law Enforcement / CERT-In / NCMEC:</strong> Only when legally compelled by court order, government mandate (72-hour compliance rule), or confirmed CSAM/imminent harm.</li>
        </ul>
      </section>

      {/* 3. View-Once Media & Residential Masking */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <EyeOff className="w-4 h-4" />
          <span>3. View-Once Media Auto-Burn &amp; Location Privacy</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          View-Once media is served via single-use access tokens and permanently erased immediately after opening (or auto-purged after <strong>72 hours</strong> if unopened). Exact residential/house event addresses are masked on the public map and revealed only after host RSVP approval.
        </p>
      </section>

      {/* 4. Data Retention & Post-Deletion Schedule */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          4. Data Retention &amp; Post-Deletion Schedule (DPDP Rule 8)
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          When you delete your account via Settings or{" "}
          <Link href="/delete-account" className="text-[#FFC629] underline">/delete-account</Link>, your public profile, photos, bio, voice notes, and discovery visibility are deleted or anonymized immediately. Limited records are retained strictly as mandated by Indian law:
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><strong>Face Verification Selfie/Video Media:</strong> Deleted within <strong>30 days</strong> post-account deletion (unless linked to a banned impersonation case).</li>
          <li><strong>Security, Traffic &amp; Audit Processing Logs:</strong> Retained for <strong>1 year</strong> as required under DPDP Rules, 2025 (Rule 8(3)) for cybersecurity audits and legal compliance.</li>
          <li><strong>Payment, Invoice &amp; Event Ticket Records:</strong> Retained for <strong>3 years</strong> to comply with Indian tax, GST, and financial audit rules.</li>
          <li><strong>Safety Reports &amp; Permanent Bans:</strong> Retained up to <strong>5 years</strong> (or as necessary) to prevent banned offenders or CSAM perpetrators from re-registering.</li>
          <li><strong>Inactive Accounts:</strong> Accounts inactive for 24+ consecutive months are scheduled for erasure after a mandatory <strong>48-hour advance notice</strong>.</li>
        </ul>
      </section>

      {/* 5. DPDP Act Data Principal Rights & Right of Nomination */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <UserCheck className="w-4 h-4" />
          <span>5. Your DPDP Rights (Access, Correction, Erasure &amp; Nomination)</span>
        </h2>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-400 pl-2">
          <li><strong>Right to Access &amp; Export:</strong> Download a machine-readable JSON copy of your profile, photos, matches, and activity anytime from <strong>Account Settings → Download My Data</strong>.</li>
          <li><strong>Right to Correction &amp; Erasure:</strong> Edit your profile anytime or permanently delete your account via Account Settings or <Link href="/delete-account" className="text-[#FFC629] underline">/delete-account</Link>.</li>
          <li><strong>Right to Withdraw Consent:</strong> Toggle GPS/notification permissions in device settings or withdraw processing consent by deleting your account.</li>
          <li><strong>Right of Nomination:</strong> Under Section 14 of the DPDP Act, 2023, you may nominate another individual to exercise your data rights in the event of death or incapacity by emailing <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline">privacy@tmd.dizitio.com</a>.</li>
          <li><strong>Breach Notification:</strong> In the unlikely event of a personal data breach, affected users and the Data Protection Board of India (DPBI) will be notified without delay within statutory timelines.</li>
        </ul>
      </section>

      {/* 6. Children's Privacy */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>6. Strict 18+ Children&apos;s Privacy</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD is strictly for adults aged <strong>18 and above</strong>. We do not knowingly collect, track, or process data of minors. Any suspected underage account is immediately banned and purged. See our{" "}
          <Link href="/child-safety" className="text-[#FFC629] underline">Child Safety Standards (CSAE Policy)</Link>.
        </p>
      </section>

      {/* Contact */}
      <section className="pt-2 border-t border-white/10 space-y-1 text-xs text-zinc-400">
        <p className="font-bold text-white flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#FFC629]" />
          <span>Privacy &amp; Grievance Officer:</span>
        </p>
        <p>Name: Aakash Nag</p>
        <p>
          Email:{" "}
          <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline">
            privacy@tmd.dizitio.com
          </a>
        </p>
        <p>Region: Madhya Pradesh, India</p>
      </section>
    </LegalPageShell>
  );
}
