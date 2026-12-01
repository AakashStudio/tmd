"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, Ban, Flag, Mail, CheckCircle2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function ChildSafetyPage() {
  return (
    <LegalPageShell
      title="Child Safety Standards & CSAE Policy"
      subtitle="Published Child Sexual Abuse and Exploitation (CSAE) prevention standards for TMD — The Match Date (operated by Aakash Nag, India), in strict compliance with Google Play Child Safety Standards, POCSO Act, 2012, and IT Rules 2021 / 2026."
      icon={<ShieldAlert className="w-5 h-5" />}
    >
      {/* 1. Zero Tolerance */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-400" />
          <span>1. Zero Tolerance for CSAE &amp; CSAM</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD maintains an absolute <strong>zero-tolerance policy</strong> against any form of Child Sexual Abuse and Exploitation (CSAE), Child Sexual Abuse Material (CSAM), online grooming, sextortion, minor trafficking, or solicitation involving anyone under 18 years of age — whether real, morphed, AI-generated, illustrated, or text-based.
        </p>
      </section>

      {/* 2. Strict 18+ Enforcement & Photo Rules */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          2. Strict 18+ Adult-Only Access &amp; Minor Photo Prohibition
        </h2>
        <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-400 pl-2">
          <li><strong>Hard 18+ Age Gate:</strong> Users must enter a valid Date of Birth verifying age ≥ 18 years AND check an explicit 18+ legal confirmation prior to onboarding. Declared underage accounts are blocked at registration and barred via Google Play &ldquo;Restrict Declared Minors&rdquo;.</li>
          <li><strong>Prohibition on Minors in Profile Photos:</strong> Profile pictures containing minors (even fully clothed childhood photos of the user, or photos of children/siblings appearing alongside or without adults) are prohibited and subject to removal.</li>
          <li><strong>No Minor-Targeting Content:</strong> Roleplay, bios, prompts, voice notes, or event listings referencing minors or underage themes are immediately removed and reported.</li>
        </ul>
      </section>

      {/* 3. In-App Reporting & 2-Hour / Immediate Response */}
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Flag className="w-4 h-4" />
          <span>3. In-App Reporting &amp; Swift Moderation Action</span>
        </h2>
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 text-xs text-zinc-300">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>In-App Report &amp; Block:</strong> Users can immediately report and block any suspicious profile, photo, chat thread, or event directly inside the Discovery Profile Sheet, 1-on-1 Chat menu, or Events Map.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Immediate Removal &amp; Permanent Ban:</strong> Upon actual knowledge or verified report of CSAM/CSAE or underage usage, TMD immediately disables and removes the offending content and permanently terminates the user&apos;s access across device/phone/email identifiers.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Authority &amp; NCMEC Reporting Pipeline:</strong> All confirmed CSAM/CSAE incidents are preserved (preserving statutory evidence logs) and promptly reported to the <strong>National Center for Missing &amp; Exploited Children (NCMEC)</strong>, the <strong>Indian National Cyber Crime Reporting Portal (cybercrime.gov.in)</strong>, <strong>NCPCR</strong>, and <strong>CERT-In</strong> in compliance with the Protection of Children from Sexual Offences (POCSO) Act, 2012.
            </span>
          </div>
        </div>
      </section>

      {/* 4. Designated Child Safety Point of Contact */}
      <section className="pt-3 border-t border-white/10 space-y-2 text-xs text-zinc-400">
        <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#FFC629]" />
          <span>4. Designated Child Safety Point of Contact</span>
        </h2>
        <p className="text-zinc-300">
          For urgent CSAE/CSAM escalations, Google Play safety inquiries, or reporting an underage user externally:
        </p>
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1 text-xs">
          <p className="text-white font-bold">Contact Officer: Aakash Nag (Safety &amp; Grievance Lead)</p>
          <p>
            Dedicated Safety Email:{" "}
            <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline font-bold">
              privacy@tmd.dizitio.com
            </a>{" "}
            |{" "}
            <a href="mailto:support@tmd.dizitio.com" className="text-[#FFC629] underline font-bold">
              support@tmd.dizitio.com
            </a>
          </p>
          <p className="text-zinc-300">
            Indian National Helplines: <strong>Childline 1098</strong> • <strong>Cybercrime 1930</strong> •{" "}
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="text-[#FFC629] underline">
              cybercrime.gov.in
            </a>
          </p>
        </div>
        <p className="text-[11px] text-zinc-500">
          See also our <Link href="/terms" className="underline text-zinc-300">Terms of Service</Link> and{" "}
          <Link href="/community-guidelines" className="underline text-zinc-300">Community Guidelines</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
