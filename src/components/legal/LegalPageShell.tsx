"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface LegalPageShellProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export const LEGAL_NAV_LINKS = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/child-safety", label: "Child Safety (CSAE)" },
  { href: "/community-guidelines", label: "Community Guidelines" },
  { href: "/safety", label: "Dating & Event Safety" },
  { href: "/refund", label: "Refund & Cancellation" },
  { href: "/cookies", label: "Cookie Policy" },
  { href: "/delete-account", label: "Delete Account" },
  { href: "/contact", label: "Grievance & Contact" },
  { href: "/plan", label: "Plans & Pricing" },
];

export const LegalPageShell: React.FC<LegalPageShellProps> = ({
  title,
  subtitle,
  lastUpdated = "December 2026",
  icon,
  children,
}) => {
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
          <span className="text-[11px] text-zinc-500 font-mono">
            Last updated: {lastUpdated}
          </span>
        </div>

        {/* Title Block */}
        <div className="space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFC629]/15 border border-[#FFC629]/30 flex items-center justify-center text-[#FFC629]">
            {icon}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-zinc-400 leading-relaxed">{subtitle}</p>
          )}
        </div>

        {/* Main Content */}
        <div className="space-y-7">{children}</div>

        {/* Footer Legal Navigation Hub */}
        <div className="pt-6 border-t border-white/10 space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            TMD Legal, Safety &amp; Compliance Hub
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-zinc-400">
            {LEGAL_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[#FFC629] transition"
              >
                {item.label} →
              </Link>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500 pt-2">
            TMD — The Match Date • Operated by Aakash Nag, Madhya Pradesh, India.
          </p>
        </div>
      </div>
    </div>
  );
};
