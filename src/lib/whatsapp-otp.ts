import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import pino from "pino";
import { config } from "./config";

export type WhatsAppConnectionStatus =
  | "DISCONNECTED"
  | "CONNECTING"
  | "QR_READY"
  | "CONNECTED";

export interface WhatsAppStateSnapshot {
  status: WhatsAppConnectionStatus;
  qrDataUrl: string | null;
  pairingCode: string | null;
  phoneNumber: string | null;
  lastError: string | null;
  hasSavedSession: boolean;
}

interface WhatsAppGlobalState {
  status: WhatsAppConnectionStatus;
  qrDataUrl: string | null;
  pairingCode: string | null;
  phoneNumber: string | null;
  lastError: string | null;
  socket: any | null;
  connectingPromise: Promise<void> | null;
  reconnectTimer: NodeJS.Timeout | null;
  sentMessages: Map<string, { message: any; ts: number }>;
}

const globalForWa = globalThis as unknown as {
  __tmdWhatsAppState?: WhatsAppGlobalState;
};

function getAuthDir(): string {
  if (process.env.WHATSAPP_AUTH_PATH) {
    return process.env.WHATSAPP_AUTH_PATH;
  }
  const baseStorage = path.dirname(path.resolve(process.cwd(), config.storage.mediaPath));
  return path.join(baseStorage, "whatsapp_auth");
}

function getState(): WhatsAppGlobalState {
  if (!globalForWa.__tmdWhatsAppState) {
    globalForWa.__tmdWhatsAppState = {
      status: "DISCONNECTED",
      qrDataUrl: null,
      pairingCode: null,
      phoneNumber: null,
      lastError: null,
      socket: null,
      connectingPromise: null,
      reconnectTimer: null,
      sentMessages: new Map(),
    };
  }
  if (!globalForWa.__tmdWhatsAppState.sentMessages) {
    globalForWa.__tmdWhatsAppState.sentMessages = new Map();
  }
  return globalForWa.__tmdWhatsAppState;
}

function hasSavedCreds(): boolean {
  try {
    return fs.existsSync(path.join(getAuthDir(), "creds.json"));
  } catch {
    return false;
  }
}

export function getWhatsAppStatus(): WhatsAppStateSnapshot {
  const s = getState();
  return {
    status: s.status,
    qrDataUrl: s.qrDataUrl,
    pairingCode: s.pairingCode,
    phoneNumber: s.phoneNumber,
    lastError: s.lastError,
    hasSavedSession: hasSavedCreds(),
  };
}

export function formatPhoneToWhatsAppJid(rawPhone: string): string | null {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }
  if (digits.length < 8 || digits.length > 15) {
    return null;
  }
  return `${digits}@s.whatsapp.net`;
}

function normalizePairingDigits(rawPhone: string): string | null {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export async function connectWhatsApp(): Promise<WhatsAppStateSnapshot> {
  const state = getState();
  if (state.status === "CONNECTED" && state.socket) {
    return getWhatsAppStatus();
  }
  if (state.connectingPromise) {
    await state.connectingPromise;
    return getWhatsAppStatus();
  }

  state.connectingPromise = (async () => {
    try {
      if (state.reconnectTimer) {
        clearTimeout(state.reconnectTimer);
        state.reconnectTimer = null;
      }

      const authDir = getAuthDir();
      if (!fs.existsSync(authDir)) {
        fs.mkdirSync(authDir, { recursive: true });
      }

      state.status = "CONNECTING";
      state.lastError = null;
      state.pairingCode = null;

      const baileys = await import("@whiskeysockets/baileys");
      const makeWASocket = baileys.default;
      const { useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion } = baileys;

      let version: [number, number, number] | undefined;
      try {
        const fetched = await Promise.race([
          fetchLatestBaileysVersion(),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("WA version timeout")), 5000)),
        ]);
        version = fetched.version;
      } catch {
        version = undefined;
      }

      const { state: authState, saveCreds } = await useMultiFileAuthState(authDir);

      if (state.socket) {
        try {
          state.socket.ws?.close();
        } catch {}
        state.socket = null;
      }

      const sock = makeWASocket({
        ...(version ? { version } : {}),
        auth: authState,
        logger: pino({ level: "warn" }) as any,
        printQRInTerminal: false,
        browser: Browsers.ubuntu("Chrome"),
        countryCode: "IN",
        markOnlineOnConnect: true,
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        getMessage: async (key: any) => {
          const msgId = key?.id;
          if (!msgId) return undefined;
          return state.sentMessages.get(msgId)?.message;
        },
      });

      state.socket = sock;

      sock.ev.on("creds.update", saveCreds);

      sock.ev.on("messages.update", (updates: any[]) => {
        for (const u of updates || []) {
          if (u?.update?.status) {
            console.log(`[WA-OTP] Message update id=${u.key?.id} status=${u.update.status}`);
          }
        }
      });

      sock.ev.on("connection.update", async (update: any) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          try {
            state.qrDataUrl = await QRCode.toDataURL(qr, { width: 320, margin: 2 });
            state.status = "QR_READY";
            state.lastError = null;
          } catch (err: any) {
            state.lastError = err?.message || "Failed to generate QR image";
          }
        }

        if (connection === "open") {
          state.status = "CONNECTED";
          state.qrDataUrl = null;
          state.pairingCode = null;
          state.lastError = null;
          const rawId: string | undefined = sock.user?.id;
          state.phoneNumber = rawId ? `+${rawId.split(":")[0].split("@")[0]}` : "Connected";
          console.log(`[WA-OTP] Connected as ${state.phoneNumber}`);
        } else if (connection === "close") {
          const statusCode = lastDisconnect?.error?.output?.statusCode;
          const isLoggedOut =
            statusCode === DisconnectReason.loggedOut ||
            statusCode === DisconnectReason.badSession;

          try {
            sock.ws?.close();
          } catch {}

          if (state.socket === sock) {
            state.socket = null;
          }

          if (isLoggedOut) {
            state.status = "DISCONNECTED";
            state.qrDataUrl = null;
            state.pairingCode = null;
            state.phoneNumber = null;
            state.lastError = "WhatsApp session logged out. Scan QR again.";
            if (fs.existsSync(authDir)) {
              fs.rmSync(authDir, { recursive: true, force: true });
            }
          } else {
            state.status = "CONNECTING";
            if (statusCode === DisconnectReason.restartRequired) {
              state.qrDataUrl = null;
              state.lastError = "Completing WhatsApp handshake...";
            } else {
              state.lastError = `Reconnecting (code ${statusCode || "network"})...`;
            }
            state.reconnectTimer = setTimeout(() => {
              connectWhatsApp().catch(() => null);
            }, statusCode === DisconnectReason.restartRequired ? 800 : 3000);
          }
        }
      });

      // Wait briefly so initial QR event or open connection is often ready on return
      const waitDeadline = Date.now() + 4500;
      while (Date.now() < waitDeadline) {
        const currentStatus = getWhatsAppStatus().status;
        if (currentStatus === "QR_READY" || currentStatus === "CONNECTED") break;
        await new Promise((r) => setTimeout(r, 200));
      }
    } catch (err: any) {
      state.status = "DISCONNECTED";
      state.lastError = err?.message || "Failed to initialize WhatsApp client";
    } finally {
      state.connectingPromise = null;
    }
  })();

  await state.connectingPromise;
  return getWhatsAppStatus();
}

export async function connectWhatsAppWithPairingCode(phoneInput: string): Promise<WhatsAppStateSnapshot> {
  const digits = normalizePairingDigits(phoneInput);
  if (!digits) {
    const state = getState();
    state.lastError = "Enter a valid phone number with country code (e.g. 919876543210).";
    return getWhatsAppStatus();
  }

  await disconnectWhatsApp();
  await connectWhatsApp();
  const state = getState();
  if (state.socket && !state.socket.authState?.creds?.registered) {
    try {
      const code = await state.socket.requestPairingCode(digits);
      state.pairingCode = code;
      state.lastError = null;
    } catch (err: any) {
      state.lastError = err?.message || "Failed to request WhatsApp pairing code.";
    }
  }
  return getWhatsAppStatus();
}

export async function disconnectWhatsApp(): Promise<WhatsAppStateSnapshot> {
  const state = getState();
  if (state.reconnectTimer) {
    clearTimeout(state.reconnectTimer);
    state.reconnectTimer = null;
  }

  if (state.socket) {
    try {
      await state.socket.logout();
    } catch {}
    try {
      state.socket.ws?.close();
    } catch {}
    state.socket = null;
  }

  const authDir = getAuthDir();
  if (fs.existsSync(authDir)) {
    fs.rmSync(authDir, { recursive: true, force: true });
  }

  state.status = "DISCONNECTED";
  state.qrDataUrl = null;
  state.pairingCode = null;
  state.phoneNumber = null;
  state.lastError = null;
  return getWhatsAppStatus();
}

export async function ensureWhatsAppAutoStart(): Promise<void> {
  const state = getState();
  if (state.status === "DISCONNECTED" && !state.connectingPromise && hasSavedCreds()) {
    await connectWhatsApp();
  }
}

async function waitForConnectedIfConnecting(maxWaitMs = 10000): Promise<void> {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    const s = getState();
    if (s.status === "CONNECTED" && s.socket) return;
    if (s.status === "DISCONNECTED" || s.status === "QR_READY") return;
    await new Promise((r) => setTimeout(r, 250));
  }
}

function cacheSentMessage(state: WhatsAppGlobalState, msgId: string | undefined, message: any): void {
  if (!msgId || !message) return;
  const now = Date.now();
  state.sentMessages.set(msgId, { message, ts: now });
  if (state.sentMessages.size > 150) {
    state.sentMessages.forEach((entry, id) => {
      if (now - entry.ts > 10 * 60 * 1000) {
        state.sentMessages.delete(id);
      }
    });
  }
}

async function waitForServerAck(sock: any, msgId: string | undefined, timeoutMs = 4500): Promise<{ acked: boolean; errorCode?: string }> {
  if (!msgId || !sock?.ws?.on) {
    return { acked: true };
  }
  const eventName = `CB:ack,class:message,id:${msgId}`;
  return new Promise((resolve) => {
    let settled = false;
    const cleanup = () => {
      try {
        sock.ws.off?.(eventName, onAck);
        sock.ws.removeListener?.(eventName, onAck);
      } catch {}
    };
    const onAck = (node: any) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      const errCode = node?.attrs?.error;
      resolve(errCode ? { acked: false, errorCode: String(errCode) } : { acked: true });
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ acked: true });
    }, timeoutMs);
    sock.ws.on(eventName, onAck);
  });
}

export async function sendWhatsAppOtp(
  phone: string,
  otp: string
): Promise<{ ok: boolean; reason?: "NOT_CONNECTED" | "INVALID_NUMBER" | "NOT_ON_WHATSAPP" | "SEND_FAILED"; message?: string }> {
  const preState = getState();
  if (preState.socket?.ws && preState.socket.ws.isOpen === false && hasSavedCreds()) {
    preState.status = "DISCONNECTED";
    preState.socket = null;
  }

  await ensureWhatsAppAutoStart();
  if (getState().status === "CONNECTING" && hasSavedCreds()) {
    await waitForConnectedIfConnecting(10000);
  }
  const state = getState();

  if (state.status !== "CONNECTED" || !state.socket) {
    console.warn(`[WA-OTP] Cannot send OTP, status=${state.status}, hasCreds=${hasSavedCreds()}`);
    return {
      ok: false,
      reason: "NOT_CONNECTED",
      message: "WhatsApp OTP sender is not connected yet.",
    };
  }

  const jid = formatPhoneToWhatsAppJid(phone);
  if (!jid) {
    return {
      ok: false,
      reason: "INVALID_NUMBER",
      message: "Invalid mobile number format.",
    };
  }

  try {
    const waLookup = await state.socket.onWhatsApp(jid);
    const check = Array.isArray(waLookup) ? waLookup[0] : waLookup?.[0];
    if (!check?.exists) {
      return {
        ok: false,
        reason: "NOT_ON_WHATSAPP",
        message: "This number is not registered on WhatsApp.",
      };
    }

    const targetJid = check.jid || jid;
    const text =
      `🔐 *TMD — The Match Date*\n\n` +
      `Your login verification code is: *${otp}*\n\n` +
      `Valid for 5 minutes. Never share this OTP with anyone.`;

    console.log(`[WA-OTP] Sending OTP to ${targetJid} from ${state.phoneNumber || state.socket?.user?.id}`);
    const sentMsg = await state.socket.sendMessage(targetJid, { text });
    const msgId = sentMsg?.key?.id;
    cacheSentMessage(state, msgId, sentMsg?.message);

    const ack = await waitForServerAck(state.socket, msgId, 4500);
    if (!ack.acked) {
      console.error(`[WA-OTP] Server rejected message id=${msgId} to=${targetJid} error=${ack.errorCode}`);
      return {
        ok: false,
        reason: "SEND_FAILED",
        message: `WhatsApp server rejected delivery (code ${ack.errorCode}).`,
      };
    }

    console.log(`[WA-OTP] Dispatched msgId=${msgId} to=${targetJid}`);
    return { ok: true };
  } catch (err: any) {
    console.error("WhatsApp OTP send error:", err?.message || err);
    return {
      ok: false,
      reason: "SEND_FAILED",
      message: err?.message || "Failed to send WhatsApp message.",
    };
  }
}
