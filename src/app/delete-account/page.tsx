"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, Download, ShieldAlert, CheckCircle2, AlertCircle, LogIn } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { useAuth } from "@/hooks/useAuth";
import { AuthModal } from "@/components/auth/AuthModal";

export default function DeleteAccountPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletedDone, setDeletedDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setErrorMsg("Please type DELETE in capital letters to confirm.");
      return;
    }

    try {
      setIsDeleting(true);
      setErrorMsg(null);
      const res = await fetch("/api/user/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete account.");
      }
      setDeletedDone(true);
      await refreshUser();
      setTimeout(() => {
        router.push("/");
      }, 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete account.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <LegalPageShell
      title="Account & Data Deletion"
      subtitle="Official self-serve account deletion portal for TMD — The Match Date (tmd.dizitio.com), compliant with Google Play Data Safety requirements and the DPDP Act, 2023."
      icon={<Trash2 className="w-5 h-5" />}
    >
      {deletedDone ? (
        <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 space-y-2 text-xs text-emerald-300">
          <div className="flex items-center gap-2 text-sm font-black text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
            <span>Account Permanently Deleted</span>
          </div>
          <p className="leading-relaxed text-zinc-200">
            Your profile, photos, voice intro, preferences, likes, and login credentials have been deleted and your session has been terminated. Redirecting to home...
          </p>
        </div>
      ) : user ? (
        <section className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-black text-rose-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              <span>Signed in as {user.phone || user.email || user.id}</span>
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Deleting your account immediately removes your discovery profile, photos, voice notes, active matches, likes, and sign-in identities. This action cannot be undone.
            </p>
          </div>

          {/* Download data option before deleting */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/10 text-xs">
            <span className="text-zinc-300">Want a copy of your data first? (DPDP Right to Access)</span>
            <a
              href="/api/user/export"
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[#FFC629] font-bold transition shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </a>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleDelete} className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-zinc-300 block mb-1">
                Type <code className="text-rose-300 font-black">DELETE</code> to confirm permanent erasure:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-rose-500/30 text-white text-xs focus:outline-none focus:border-rose-400"
              />
            </div>
            <button
              type="submit"
              disabled={isDeleting || confirmText.trim().toUpperCase() !== "DELETE"}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs transition cursor-pointer"
            >
              {isDeleting ? "Deleting Account..." : "Permanently Delete My Account & Profile"}
            </button>
          </form>
        </section>
      ) : (
        <section className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
          <h2 className="text-sm font-extrabold text-[#FFC629]">
            How to Delete Your TMD Account Online
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            You can permanently delete your TMD account anytime in two ways:
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-zinc-300 pl-1">
            <li>
              <strong>Inside the App or Website:</strong> Open <strong>Profile → Account Settings (⚙️) → Delete Account</strong> and confirm with <code className="text-amber-300">DELETE</code>.
            </li>
            <li>
              <strong>Sign In Directly Here:</strong> Log in below using your registered phone number or email to immediately delete your account on this page.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FFC629] text-black font-black text-xs hover:brightness-105 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Delete Account</span>
          </button>
          <p className="text-[11px] text-zinc-400 pt-1">
            If you no longer have access to your phone/email, email{" "}
            <a href="mailto:privacy@tmd.dizitio.com" className="text-[#FFC629] underline font-bold">
              privacy@tmd.dizitio.com
            </a>{" "}
            with subject <em>&ldquo;Account Deletion Request&rdquo;</em> for manual erasure within 15 days.
          </p>
        </section>
      )}

      {/* What gets deleted vs retained */}
      <section className="space-y-2.5">
        <h2 className="text-base font-extrabold text-[#FFC629]">
          Data Deleted vs. Legally Retained
        </h2>
        <div className="space-y-2 text-xs text-zinc-300">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <strong className="text-emerald-400 block mb-1">Deleted Immediately:</strong>
            <p className="text-zinc-400 leading-relaxed">
              Your display name, phone number, email address, Google/OTP login tokens, date of birth, bio, photos, voice bio, GPS/location preferences, discovery visibility, pending likes/passes, and push notification tokens.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <strong className="text-amber-300 block mb-1">Retained Only for Statutory Compliance (Privacy Policy Section 4):</strong>
            <ul className="list-disc list-inside space-y-1 text-zinc-400 pl-1">
              <li>Face verification media: erased within <strong>30 days</strong> (unless tied to banned impersonation).</li>
              <li>Security &amp; processing logs: <strong>1 year</strong> under DPDP Rules, 2025 Rule 8(3).</li>
              <li>Payment &amp; GST ticket records: <strong>3 years</strong> under Indian financial/tax regulations.</li>
              <li>Safety reports &amp; permanent ban records: up to <strong>5 years</strong> to prevent abuse or CSAM re-registration.</li>
            </ul>
          </div>
        </div>
        <p className="text-[11px] text-zinc-500">
          Note: Deleting your account does not automatically cancel recurring external Google Play or UPI Autopay mandates; manage external mandates in Google Play or your UPI app. See{" "}
          <Link href="/refund" className="underline text-zinc-300">Refund Policy</Link>.
        </p>
      </section>

      {showAuthModal && (
        <AuthModal
          onSuccess={async () => {
            setShowAuthModal(false);
            await refreshUser();
          }}
          onCancel={() => setShowAuthModal(false)}
        />
      )}
    </LegalPageShell>
  );
}
