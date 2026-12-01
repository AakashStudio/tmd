"use client";

import React from "react";
import Link from "next/link";
import { Cookie, Settings, ShieldCheck } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function CookiePolicyPage() {
  return (
    <LegalPageShell
      title="Cookie & Local Storage Policy"
      subtitle="This policy explains how TMD — The Match Date (tmd.dizitio.com and mobile wrappers) uses essential HTTP cookies, browser storage, and service workers."
      icon={<Cookie className="w-5 h-5" />}
    >
      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>1. Strictly Necessary Cookies (Authentication &amp; Security)</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD uses strictly necessary, HTTP-only, secure cookies exclusively to keep you signed in and protect login flows from CSRF attacks:
        </p>
        <div className="space-y-2 text-xs text-zinc-300 bg-white/5 border border-white/10 p-4 rounded-2xl">
          <div>
            <code className="text-[#FFC629] font-bold">tmd_session</code> — Encrypted JWT session cookie (30-day TTL, HttpOnly, SameSite=Lax) to authenticate your logged-in account.
          </div>
          <div>
            <code className="text-[#FFC629] font-bold">g_oauth_state</code> — Short-lived cryptographic CSRF state cookie used during Google OAuth sign-in.
          </div>
          <div>
            <code className="text-[#FFC629] font-bold">tmd_admin_session</code> — Restricted administrative session cookie used strictly for internal safety moderation.
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629] flex items-center gap-2">
          <Settings className="w-4 h-4" />
          <span>2. Browser Storage &amp; Service Workers</span>
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          We store minimal functional UI state locally on your device to improve responsiveness:
        </p>
        <ul className="list-disc list-inside space-y-1 text-xs text-zinc-400 pl-2">
          <li><code className="text-zinc-200">tmd_location_permission</code> (localStorage) — Remembers whether you approved location detection prompts.</li>
          <li><code className="text-zinc-200">tmd_push_dismissed_at</code> (localStorage) — Avoids repeatedly prompting for push notifications right after dismissal.</li>
          <li><code className="text-zinc-200">tmd_chat_tab</code> (sessionStorage) — Remembers your active chat tab while navigating between matches.</li>
          <li><code className="text-zinc-200">sw.js</code> (Service Worker) — Registers Web Push notifications when explicitly permitted by you.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          3. No Third-Party Ad-Tracking Pixels
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          TMD does <strong>not</strong> sell cookie profiles or embed cross-site third-party advertising retargeting pixels. Payment gateways (Razorpay) and sign-in providers (Google) set their own strictly necessary session/fraud-prevention cookies only during checkout or authentication.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          4. Managing Cookies
        </h2>
        <p className="text-xs text-zinc-300 leading-relaxed">
          You can clear cookies and local storage anytime via your browser settings or log out from Account Settings to immediately clear <code className="text-[#FFC629]">tmd_session</code>. Note that disabling strictly necessary cookies will prevent login and checkout from functioning. See our{" "}
          <Link href="/privacy" className="text-[#FFC629] underline">Privacy Policy</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
