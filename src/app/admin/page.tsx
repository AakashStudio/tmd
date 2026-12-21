"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Users,
  CheckCircle,
  AlertTriangle,
  Lock,
  LogOut,
  FileCheck,
  Ban,
  Clock,
  History,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function AdminPage() {
  const [admin, setAdmin] = useState<any>(null);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"VERIFICATIONS" | "REPORTS" | "PAYMENTS" | "LOGS" | "WHATSAPP">("VERIFICATIONS");
  const [stats, setStats] = useState<any>(null);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [waStatus, setWaStatus] = useState<{
    status: string;
    qrDataUrl: string | null;
    pairingCode: string | null;
    phoneNumber: string | null;
    lastError: string | null;
  } | null>(null);
  const [waPairingPhone, setWaPairingPhone] = useState("");
  const [waBusy, setWaBusy] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load Dashboard Data
  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        const data = await res.json();
        setAdmin(data.admin);
        setStats(data.stats);

        // Fetch Verifications
        const vRes = await fetch("/api/admin/verifications");
        if (vRes.ok) {
          const vData = await vRes.json();
          setVerifications(vData.requests || []);
        }

        // Fetch Reports
        const rRes = await fetch("/api/admin/reports");
        if (rRes.ok) {
          const rData = await rRes.json();
          setReports(rData.reports || []);
        }

        // Fetch Payments
        const pRes = await fetch("/api/admin/payments");
        if (pRes.ok) {
          const pData = await pRes.json();
          setPayments(pData.payments || []);
        }

        // Fetch Logs
        const lRes = await fetch("/api/admin/audit-logs");
        if (lRes.ok) {
          const lData = await lRes.json();
          setLogs(lData.logs || []);
        }

        // Fetch WhatsApp OTP Bot Status
        const wRes = await fetch("/api/admin/whatsapp");
        if (wRes.ok) {
          setWaStatus(await wRes.json());
        }
      } else {
        setAdmin(null);
      }
    } catch {
      setAdmin(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab")?.toUpperCase();
      if (tab === "WHATSAPP" || tab === "VERIFICATIONS" || tab === "REPORTS" || tab === "PAYMENTS" || tab === "LOGS") {
        setActiveTab(tab);
      }
    }
    loadDashboard();
  }, []);

  useEffect(() => {
    if (!admin || activeTab !== "WHATSAPP") return;
    const poll = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/whatsapp");
        if (res.ok) setWaStatus(await res.json());
      } catch {}
    }, 3000);
    return () => clearInterval(poll);
  }, [admin, activeTab]);

  const handleWhatsAppAction = async (action: "connect" | "disconnect" | "pairing") => {
    setWaBusy(true);
    try {
      const res = await fetch("/api/admin/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "pairing"
            ? { action, phoneNumber: waPairingPhone }
            : { action }
        ),
      });
      if (res.ok) {
        setWaStatus(await res.json());
      }
    } finally {
      setWaBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      setAdmin(data.admin);
      await loadDashboard();
    } catch (err: any) {
      setLoginError(err.message || "Invalid credentials");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerificationDecision = async (id: string, decision: "APPROVE" | "REJECT") => {
    try {
      const res = await fetch(`/api/admin/verifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update verification");
      }

      alert(`Verification request ${decision === "APPROVE" ? "Approved" : "Rejected"}`);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Error processing verification");
    }
  };

  const handleReportAction = async (id: string, action: "BAN_USER" | "DISMISS") => {
    try {
      const res = await fetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to action report");
      }

      alert(`Report action completed: ${action}`);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Error actioning report");
    }
  };

  const handlePaymentAction = async (paymentId: string, action: "APPROVE" | "REJECT") => {
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, action }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process payment");
      }

      alert(data.message || `Payment ${action === "APPROVE" ? "Approved" : "Rejected"} successfully!`);
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Error processing payment");
    }
  };

  // 1. Unauthenticated Admin Login Screen
  if (!admin) {
    return (
      <div className="min-h-screen bg-[#121110] text-[#F5F4F2] flex items-center justify-center p-4 overflow-x-hidden box-border">
        <div className="w-full max-w-sm rounded-2xl bg-[#191816] border border-[#2e2c28] p-6 space-y-5 shadow-xl box-border">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#22201d] border border-[#35322d] flex items-center justify-center text-rose-500 mb-2">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#F5F4F2]">TMD Backoffice</h1>
            <p className="text-xs text-[#959088]">Authorized Moderation Console</p>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div>
              <label className="text-[#A8A39B] block mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@thematchdate.com"
                className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="text-[#A8A39B] block mb-1">Password</label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] focus:outline-none focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 rounded-lg font-bold text-xs text-white bg-rose-600 hover:bg-rose-500 transition shadow-sm disabled:opacity-50"
            >
              {isLoggingIn ? "Authenticating..." : "Sign In to Console"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Authenticated Admin Moderation Console
  return (
    <div className="min-h-screen bg-[#121110] text-[#F5F4F2] p-4 max-w-4xl mx-auto space-y-6 overflow-x-hidden box-border">
      {/* Top Header */}
      <header className="flex items-center justify-between pb-4 border-b border-[#2e2c28]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-rose-600 flex items-center justify-center font-bold text-sm">
            TMD
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-[#F5F4F2]">TMD Moderation Console</h1>
            <p className="text-[11px] text-[#959088]">
              Logged in as <span className="text-[#C9C6C1] font-semibold">{admin.email}</span> ({admin.role})
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setAdmin(null);
            document.cookie = "tmd_admin_session=; Max-Age=0; path=/;";
          }}
          className="p-2 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#A8A39B] hover:text-[#F5F4F2] transition text-xs flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </header>

      {/* KPI Cards Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-4 bg-[#191816] border-[#2e2c28] space-y-1">
            <span className="text-xs text-[#959088] flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-blue-400" /> Total Users
            </span>
            <div className="text-xl font-bold text-[#F5F4F2]">{stats.totalUsers}</div>
            <span className="text-[10px] text-[#A8A39B]">{stats.activeUsers} Active</span>
          </Card>

          <Card className="p-4 bg-[#191816] border-[#2e2c28] space-y-1">
            <span className="text-xs text-[#959088] flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Active Subs
            </span>
            <div className="text-xl font-bold text-[#F5F4F2]">{stats.activeSubscriptions}</div>
            <span className="text-[10px] text-emerald-400">Paid Members</span>
          </Card>

          <Card className="p-4 bg-[#191816] border-[#2e2c28] space-y-1">
            <span className="text-xs text-[#959088] flex items-center gap-1">
              <FileCheck className="w-3.5 h-3.5 text-[#FFC629]" /> Verifications
            </span>
            <div className="text-xl font-bold text-[#F5F4F2]">{stats.pendingVerifications}</div>
            <span className="text-[10px] text-[#FFC629]">Needs Review</span>
          </Card>

          <Card className="p-4 bg-[#191816] border-[#2e2c28] space-y-1">
            <span className="text-xs text-[#959088] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Safety Reports
            </span>
            <div className="text-xl font-bold text-[#F5F4F2]">{stats.pendingReports}</div>
            <span className="text-[10px] text-rose-400">Pending Action</span>
          </Card>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-[#2e2c28] gap-6 text-xs font-semibold overflow-x-auto scrollbar-none whitespace-nowrap">
        <button
          onClick={() => setActiveTab("VERIFICATIONS")}
          className={`pb-3 transition ${
            activeTab === "VERIFICATIONS"
              ? "text-rose-500 border-b-2 border-rose-500"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          Verification Queue ({verifications.filter((v) => v.status === "PENDING").length})
        </button>

        <button
          onClick={() => setActiveTab("REPORTS")}
          className={`pb-3 transition ${
            activeTab === "REPORTS"
              ? "text-rose-500 border-b-2 border-rose-500"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          Safety Reports ({reports.filter((r) => r.status === "PENDING").length})
        </button>

        <button
          onClick={() => setActiveTab("PAYMENTS")}
          className={`pb-3 transition ${
            activeTab === "PAYMENTS"
              ? "text-rose-500 border-b-2 border-rose-500"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          Payments Queue ({payments.filter((p) => p.status === "PENDING").length})
        </button>

        <button
          onClick={() => setActiveTab("LOGS")}
          className={`pb-3 transition ${
            activeTab === "LOGS"
              ? "text-rose-500 border-b-2 border-rose-500"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          Audit History
        </button>

        <button
          onClick={() => setActiveTab("WHATSAPP")}
          className={`pb-3 transition ${
            activeTab === "WHATSAPP"
              ? "text-emerald-400 border-b-2 border-emerald-400"
              : "text-[#959088] hover:text-[#C9C6C1]"
          }`}
        >
          WhatsApp OTP ({waStatus?.status === "CONNECTED" ? "Live" : "Setup"})
        </button>
      </div>

      {/* Main Tab Content */}
      <main className="space-y-4">
        {/* TAB 1: VERIFICATIONS */}
        {activeTab === "VERIFICATIONS" && (
          <div className="space-y-3">
            {verifications.length === 0 ? (
              <div className="text-center py-12 text-[#959088] text-xs">
                No verification requests pending.
              </div>
            ) : (
              verifications.map((v) => (
                <Card key={v.id} className="p-4 bg-[#191816] border-[#2e2c28] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F5F4F2]">{v.user.name}</span>
                      <span className="text-[#959088]">• {v.user.phone}</span>
                      <span className="text-[#959088]">• {v.user.city}</span>
                    </div>
                    <Badge variant={v.status === "VERIFIED" ? "verified" : "neutral"}>
                      {v.requestType} • {v.status}
                    </Badge>
                  </div>

                  {v.requestType === "FACE_VERIFICATION" && (
                    <div className="text-xs text-[#C9C6C1] bg-[#22201d] p-2.5 rounded-lg border border-[#35322d] space-y-1">
                      <div className="font-semibold text-[#FFC629]">Live Face Verification Submission</div>
                      {(v.payload?.videoUrl || v.payload?.selfieUrl) && (
                        <a
                          href={v.payload.videoUrl || v.payload.selfieUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-rose-400 underline inline-block"
                        >
                          Inspect Captured Face Media →
                        </a>
                      )}
                    </div>
                  )}

                  {v.requestType === "DOB_CORRECTION" && (
                    <div className="text-xs text-[#C9C6C1] bg-[#22201d] p-2.5 rounded-lg border border-[#35322d]">
                      <div>Current: Age {v.user.currentAge} (DOB: {new Date(v.user.currentDob).toLocaleDateString()})</div>
                      <div className="font-semibold text-[#FFC629]">
                        Requested: {new Date(v.payload.requestedDob).toLocaleDateString()}
                      </div>
                      {v.payload.documentUrl && (
                        <div className="pt-1">
                          <a href={v.payload.documentUrl} target="_blank" rel="noreferrer" className="text-rose-400 underline">
                            View Proof Document →
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {v.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => handleVerificationDecision(v.id, "APPROVE")}
                        className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleVerificationDecision(v.id, "REJECT")}
                        className="py-1.5 px-3 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#C9C6C1] font-medium text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 2: REPORTS */}
        {activeTab === "REPORTS" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="text-center py-12 text-[#959088] text-xs">
                No user or event reports pending.
              </div>
            ) : (
              reports.map((r) => (
                <Card key={r.id} className="p-4 bg-[#191816] border-[#2e2c28] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-rose-400">Report: {r.reason}</span>
                    <Badge variant={r.status === "ACTIONED" ? "pro" : "neutral"}>
                      {r.status}
                    </Badge>
                  </div>

                  <div className="text-xs text-[#C9C6C1] space-y-1">
                    <p>Reporter: <span className="font-semibold text-[#F5F4F2]">{r.reporter.name}</span></p>
                    {r.reportedUser && (
                      <p>
                        Reported User: <span className="font-semibold text-[#F5F4F2]">{r.reportedUser.name}</span> (Status: {r.reportedUser.status})
                      </p>
                    )}
                    {r.details && <p className="text-[#A8A39B] italic">&quot;{r.details}&quot;</p>}
                  </div>

                  {r.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      {r.reportedUser && (
                        <button
                          onClick={() => handleReportAction(r.id, "BAN_USER")}
                          className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" /> Ban User
                        </button>
                      )}
                      <button
                        onClick={() => handleReportAction(r.id, "DISMISS")}
                        className="py-1.5 px-3 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#C9C6C1] font-medium text-xs"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: PAYMENTS QUEUE */}
        {activeTab === "PAYMENTS" && (
          <div className="space-y-3">
            {payments.length === 0 ? (
              <div className="text-center py-12 text-[#959088] text-xs">
                No payment transactions recorded yet.
              </div>
            ) : (
              payments.map((p) => (
                <Card key={p.id} className="p-4 bg-[#191816] border-[#2e2c28] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F5F4F2]">
                        {p.user?.profile?.name || "User"}
                      </span>
                      <span className="text-[#959088]">• {p.user?.phone || p.user?.email || p.userId.slice(0, 8)}</span>
                      {p.user?.profile?.city && (
                        <span className="text-[#959088]">• {p.user.profile.city}</span>
                      )}
                    </div>
                    <Badge
                      variant={
                        p.status === "SUCCESS"
                          ? "verified"
                          : p.status === "PENDING"
                          ? "pro"
                          : "neutral"
                      }
                    >
                      {p.status}
                    </Badge>
                  </div>

                  <div className="text-xs text-[#C9C6C1] bg-[#22201d] p-3 rounded-lg border border-[#35322d] space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#A8A39B]">Plan:</span>
                      <span className="font-bold text-[#FFC629]">{p.plan?.name || "VIP Plan"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A39B]">Amount:</span>
                      <span className="font-bold text-emerald-400 font-mono">₹{p.amount / 100}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A39B]">Submitted UTR / Ref:</span>
                      <span className="font-mono font-bold text-[#F5F4F2] bg-[#191816] px-2 py-0.5 rounded border border-[#35322d]">
                        {p.razorpayPaymentId || "None"}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#959088]">
                      <span>Order ID:</span>
                      <span className="font-mono">{p.razorpayOrderId}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#959088]">
                      <span>Date:</span>
                      <span>{new Date(p.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  {p.status === "PENDING" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => handlePaymentAction(p.id, "APPROVE")}
                        className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                      >
                        ✓ Approve & Activate PRO
                      </button>
                      <button
                        onClick={() => handlePaymentAction(p.id, "REJECT")}
                        className="py-1.5 px-3 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#C9C6C1] font-medium text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: AUDIT LOGS */}
        {activeTab === "LOGS" && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-[#959088] text-xs">
                No audit log entries recorded.
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-[#191816] border border-[#2e2c28] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#F5F4F2] mr-2">{log.action}</span>
                    <span className="text-[#959088]">{log.targetType} ({log.targetId.slice(0, 10)}...)</span>
                  </div>
                  <div className="text-right text-[11px] text-[#959088]">
                    <div>{log.adminUser?.email}</div>
                    <div>{new Date(log.createdAt).toLocaleString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: WHATSAPP OTP GATEWAY */}
        {activeTab === "WHATSAPP" && (
          <Card className="p-5 bg-[#191816] border-[#2e2c28] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#F5F4F2]">WhatsApp OTP Sender (₹0 Self-Hosted)</h2>
                <p className="text-xs text-[#A8A39B]">
                  Link a secondary WhatsApp number once via QR code to send login OTPs automatically.
                </p>
              </div>
              <Badge variant={waStatus?.status === "CONNECTED" ? "pro" : "neutral"}>
                {waStatus?.status || "DISCONNECTED"}
              </Badge>
            </div>

            {waStatus?.phoneNumber && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                Connected WhatsApp Account: <span className="font-mono font-bold">{waStatus.phoneNumber}</span>
              </div>
            )}

            {waStatus?.lastError && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                {waStatus.lastError}
              </div>
            )}

            {waStatus?.qrDataUrl && waStatus.status !== "CONNECTED" && (
              <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-white text-black max-w-xs mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={waStatus.qrDataUrl} alt="WhatsApp Link QR" className="w-56 h-56" />
                <p className="text-[11px] font-semibold text-center text-zinc-700">
                  WhatsApp → Linked Devices → Link a Device → Scan QR
                </p>
              </div>
            )}

            {waStatus?.pairingCode && waStatus.status !== "CONNECTED" && (
              <div className="p-4 rounded-xl bg-[#22201d] border border-[#FFC629]/45 text-center space-y-1.5 max-w-xs mx-auto">
                <p className="text-[11px] text-[#A8A39B]">Enter this 8-digit code in WhatsApp → Link with phone number:</p>
                <div className="text-2xl font-black tracking-widest text-[#FFC629] font-mono">
                  {waStatus.pairingCode}
                </div>
              </div>
            )}

            {waStatus?.status !== "CONNECTED" && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-2 items-center">
                  <button
                    disabled={waBusy}
                    onClick={() => handleWhatsAppAction("connect")}
                    className="py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
                  >
                    {waBusy ? "Generating QR..." : "Connect / Generate QR"}
                  </button>
                  {waStatus?.status !== "DISCONNECTED" && (
                    <button
                      disabled={waBusy}
                      onClick={() => handleWhatsAppAction("disconnect")}
                      className="py-2.5 px-4 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#E5E2DC] font-semibold text-xs disabled:opacity-50 cursor-pointer"
                    >
                      Reset / Disconnect
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-[#2e2c28]">
                  <input
                    type="tel"
                    placeholder="Phone with 91 (e.g. 919876543210)"
                    value={waPairingPhone}
                    onChange={(e) => setWaPairingPhone(e.target.value)}
                    className="flex-1 min-w-[190px] px-3 py-2 rounded-lg bg-[#141311] border border-[#35322d] text-xs text-[#F5F4F2] focus:outline-none focus:border-[#FFC629]"
                  />
                  <button
                    disabled={waBusy || waPairingPhone.replace(/\D/g, "").length < 10}
                    onClick={() => handleWhatsAppAction("pairing")}
                    className="py-2 px-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-xs disabled:opacity-50 cursor-pointer"
                  >
                    Get 8-Digit Code
                  </button>
                </div>
              </div>
            )}

            {waStatus?.status === "CONNECTED" && (
              <div className="flex gap-3">
                <button
                  disabled={waBusy}
                  onClick={() => handleWhatsAppAction("disconnect")}
                  className="py-2 px-4 rounded-lg bg-[#22201d] hover:bg-[#2a2723] border border-[#35322d] text-[#E5E2DC] font-semibold text-xs disabled:opacity-50 cursor-pointer"
                >
                  Disconnect Session
                </button>
              </div>
            )}
          </Card>
        )}
      </main>
    </div>
  );
}
