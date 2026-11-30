"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, MapPin, Clock, ShieldCheck, HelpCircle } from "lucide-react";

export default function ContactUsPage() {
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
          <span className="text-[11px] text-zinc-500 font-mono">TMD Support Desk</span>
        </div>

        <div className="space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC629]/15 border border-[#FFC629]/30 flex items-center justify-center text-[#FFC629]">
            <HelpCircle className="w-5 h-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Contact Us &amp; Grievance Redressal
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Have questions about memberships, event ticketing, technical support, or user safety? We are here to assist you.
          </p>
        </div>

        {/* Contact Information Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Card 1: Support Email */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 space-y-2">
            <div className="flex items-center gap-2 text-[#FFC629]">
              <Mail className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Customer Support</span>
            </div>
            <p className="text-xs text-zinc-300">
              For general inquiries, membership activation, or payment queries:
            </p>
            <a
              href="mailto:support@tmd.dizitio.com"
              className="text-xs font-bold text-amber-400 underline block"
            >
              support@tmd.dizitio.com
            </a>
          </div>

          {/* Card 2: Privacy & Grievance */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 space-y-2">
            <div className="flex items-center gap-2 text-[#FFC629]">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Grievance Officer</span>
            </div>
            <p className="text-xs text-zinc-300">
              In accordance with Information Technology Act, 2000 &amp; rules:
            </p>
            <a
              href="mailto:privacy@tmd.dizitio.com"
              className="text-xs font-bold text-amber-400 underline block"
            >
              privacy@tmd.dizitio.com
            </a>
          </div>
        </div>

        {/* Operating Address & Timing */}
        <section className="space-y-3 pt-2">
          <h2 className="text-sm font-extrabold text-[#FFC629] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#FFC629]" />
            <span>Registered Brand &amp; Office Address</span>
          </h2>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5 text-xs text-zinc-300">
            <p className="font-bold text-white">The Match Date (TMD)</p>
            <p className="text-zinc-400">Operated by Dizitio Technologies</p>
            <p className="text-zinc-400">Madhya Pradesh, India</p>
            <p className="text-zinc-400">Official Portal: <a href="https://tmd.dizitio.com" className="text-[#FFC629] underline">https://tmd.dizitio.com</a></p>
          </div>
        </section>

        {/* Working Hours */}
        <section className="space-y-2">
          <h2 className="text-sm font-extrabold text-[#FFC629] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#FFC629]" />
            <span>Operating Hours &amp; Response SLA</span>
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Our support desk operates <strong>Monday to Saturday, 10:00 AM – 7:00 PM IST</strong>. All ticket queries and customer inquiries received via email are acknowledged and resolved within <strong>24 to 48 business hours</strong>.
          </p>
        </section>

        {/* Quick Links */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap gap-4 text-xs font-semibold text-zinc-400">
          <Link href="/terms" className="hover:text-amber-400 transition">Terms of Service →</Link>
          <Link href="/privacy" className="hover:text-amber-400 transition">Privacy Policy →</Link>
          <Link href="/refund" className="hover:text-amber-400 transition">Refund &amp; Cancellation Policy →</Link>
          <Link href="/plan" className="hover:text-amber-400 transition">View Plans &amp; Pricing →</Link>
        </div>
      </div>
    </div>
  );
}
