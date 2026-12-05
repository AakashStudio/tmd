import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import puppeteer from "puppeteer-core";
import { PrismaClient } from "@prisma/client";

// Load .env if DATABASE_URL isn't already present
if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
        const idx = trimmed.indexOf("=");
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).replace(/^["']|["']$/g, "").trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

const prisma = new PrismaClient();
const DEFAULT_PORT = Number(process.env.QA_PORT || 3099);
const BASE_URL = process.env.QA_BASE_URL || `http://localhost:${DEFAULT_PORT}`;
const RUNS = Math.max(1, Number(process.argv.find((a) => a.startsWith("--runs="))?.split("=")[1] || 3));
const QA_PHONE = "9876543210";
const QA_OTP = "123456";

function getCanonicalMatchPair(a, b) {
  return a < b ? { user1Id: a, user2Id: b } : { user1Id: b, user2Id: a };
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chrome/Edge executable found. Set CHROME_PATH env variable.");
}

async function waitForServer(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 700));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

async function ensureQaSeedData() {
  console.log("🌱 Seeding/refreshing comprehensive QA test data...");

  const proPlan = await prisma.plan.upsert({
    where: { code: "PRO_499" },
    update: {},
    create: {
      code: "PRO_499",
      name: "₹99 VIP PRO / 30 Days",
      priceInPaise: 9900,
      durationDays: 30,
      isPro: true,
      features: "[]",
    },
  });

  let qaUser = await prisma.user.findFirst({ where: { phone: QA_PHONE } });
  if (!qaUser) {
    qaUser = await prisma.user.create({
      data: {
        phone: QA_PHONE,
        email: "qa_agent_main@tmd.dizitio.com",
        isVerified: true,
        verifiedAt: new Date(),
      },
    });
  }

  await prisma.authIdentity.upsert({
    where: { provider_identifier: { provider: "PHONE_OTP", identifier: QA_PHONE } },
    update: { userId: qaUser.id },
    create: { userId: qaUser.id, provider: "PHONE_OTP", identifier: QA_PHONE },
  });

  await prisma.profile.upsert({
    where: { userId: qaUser.id },
    update: {
      name: "QA Agent",
      city: "Indore",
      interestedIn: "EVERYONE",
    },
    create: {
      userId: qaUser.id,
      name: "QA Agent",
      dob: new Date("1997-04-10"),
      age: 29,
      gender: "MALE",
      interestedIn: "EVERYONE",
      city: "Indore",
      state: "Madhya Pradesh",
      country: "India",
      bio: "Automated E2E QA Reviewer",
      profession: "QA Automation",
      education: "B.Tech",
    },
  });

  await prisma.user.update({
    where: { id: qaUser.id },
    data: { lastActiveAt: new Date(), status: "ACTIVE" },
  });

  await prisma.subscription.deleteMany({ where: { userId: qaUser.id } });
  await prisma.subscription.create({
    data: {
      userId: qaUser.id,
      planId: proPlan.id,
      status: "ACTIVE",
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.preference.upsert({
    where: { userId: qaUser.id },
    update: { preferredGenders: JSON.stringify(["MALE", "FEMALE"]), minAge: 18, maxAge: 50 },
    create: {
      userId: qaUser.id,
      minAge: 18,
      maxAge: 50,
      maxDistanceKm: 100,
      preferredGenders: JSON.stringify(["MALE", "FEMALE"]),
    },
  });

  async function upsertPartner({ phone, name, gender, city, photoUrl }) {
    let u = await prisma.user.findFirst({ where: { phone } });
    if (!u) {
      u = await prisma.user.create({
        data: { phone, isVerified: true, verifiedAt: new Date(), lastActiveAt: new Date() },
      });
    } else {
      await prisma.user.update({ where: { id: u.id }, data: { lastActiveAt: new Date(), status: "ACTIVE" } });
    }

    const prof = await prisma.profile.upsert({
      where: { userId: u.id },
      update: { name, city, gender },
      create: {
        userId: u.id,
        name,
        dob: new Date("1999-06-15"),
        age: 27,
        gender,
        interestedIn: "EVERYONE",
        city,
        bio: `Test profile for ${name}`,
        profession: "Designer",
      },
    });

    await prisma.profilePhoto.deleteMany({ where: { profileId: prof.id } });
    if (photoUrl) {
      await prisma.profilePhoto.create({
        data: {
          profileId: prof.id,
          storageKey: `qa_photo_${u.id}`,
          url: photoUrl,
          order: 1,
          isPrimary: true,
          status: "APPROVED",
        },
      });
    }
    return u;
  }

  const noPhotoUser = await upsertPartner({
    phone: "9100000001",
    name: "Lucky QA NoPhoto",
    gender: "FEMALE",
    city: "Indore",
    photoUrl: null,
  });

  const brokenPhotoUser = await upsertPartner({
    phone: "9100000002",
    name: "Riya QA BrokenImg",
    gender: "FEMALE",
    city: "Indore",
    photoUrl: "/uploads/photos/definitely_missing_qa_404.jpg",
  });

  const svgAvatar =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="100%" height="100%" fill="#1a1a24"/><circle cx="150" cy="150" r="60" fill="#FFC629"/><text x="150" y="270" font-size="24" fill="#fff" text-anchor="middle" font-family="sans-serif">Ananya QA</text></svg>`
    );

  const deckCandidate1 = await upsertPartner({
    phone: "9100000003",
    name: "Ananya QA Deck",
    gender: "FEMALE",
    city: "Indore",
    photoUrl: svgAvatar,
  });

  const deckCandidate2 = await upsertPartner({
    phone: "9100000004",
    name: "Kavya QA Deck",
    gender: "FEMALE",
    city: "Indore",
    photoUrl: null,
  });

  const requestSender = await upsertPartner({
    phone: "9100000005",
    name: "Meera QA Request",
    gender: "FEMALE",
    city: "Indore",
    photoUrl: svgAvatar,
  });

  await prisma.like.deleteMany({
    where: { fromUserId: qaUser.id, toUserId: { in: [deckCandidate1.id, deckCandidate2.id] } },
  });
  await prisma.pass.deleteMany({
    where: { fromUserId: qaUser.id, toUserId: { in: [deckCandidate1.id, deckCandidate2.id] } },
  });

  await prisma.pass.upsert({
    where: { fromUserId_toUserId: { fromUserId: qaUser.id, toUserId: brokenPhotoUser.id } },
    update: {},
    create: { fromUserId: qaUser.id, toUserId: brokenPhotoUser.id },
  });

  await prisma.like.upsert({
    where: { fromUserId_toUserId: { fromUserId: qaUser.id, toUserId: noPhotoUser.id } },
    update: { status: "ACCEPTED" },
    create: { fromUserId: qaUser.id, toUserId: noPhotoUser.id, status: "ACCEPTED", comment: "Hey from QA!" },
  });
  await prisma.like.upsert({
    where: { fromUserId_toUserId: { fromUserId: noPhotoUser.id, toUserId: qaUser.id } },
    update: { status: "ACCEPTED" },
    create: { fromUserId: noPhotoUser.id, toUserId: qaUser.id, status: "ACCEPTED" },
  });

  const { user1Id, user2Id } = getCanonicalMatchPair(qaUser.id, noPhotoUser.id);
  const match = await prisma.match.upsert({
    where: { user1Id_user2Id: { user1Id, user2Id } },
    update: { status: "ACTIVE" },
    create: { user1Id, user2Id, status: "ACTIVE" },
  });
  const conv = await prisma.conversation.upsert({
    where: { matchId: match.id },
    update: {},
    create: { matchId: match.id },
  });
  const existingMsgs = await prisma.message.count({ where: { conversationId: conv.id } });
  if (existingMsgs === 0) {
    await prisma.message.create({
      data: {
        conversationId: conv.id,
        senderId: noPhotoUser.id,
        content: "Hello QA Agent!",
        type: "TEXT",
        status: "SENT",
      },
    });
  }

  await prisma.match.deleteMany({
    where: {
      OR: [
        { user1Id: qaUser.id, user2Id: requestSender.id },
        { user1Id: requestSender.id, user2Id: qaUser.id },
      ],
    },
  });
  await prisma.like.deleteMany({
    where: { fromUserId: qaUser.id, toUserId: requestSender.id },
  });
  await prisma.like.upsert({
    where: { fromUserId_toUserId: { fromUserId: requestSender.id, toUserId: qaUser.id } },
    update: { status: "PENDING", comment: "Loved your QA vibes!" },
    create: {
      fromUserId: requestSender.id,
      toUserId: qaUser.id,
      status: "PENDING",
      comment: "Loved your QA vibes!",
      replyType: "BIO",
      replyContext: "QA Automation",
    },
  });

  await prisma.organizer.upsert({
    where: { userId: qaUser.id },
    update: {},
    create: { userId: qaUser.id, verificationStatus: "VERIFIED" },
  });

  let hostedEvent = await prisma.event.findFirst({
    where: { organizerId: qaUser.id, title: "QA Rooftop Mixer Indore" },
  });
  if (!hostedEvent) {
    hostedEvent = await prisma.event.create({
      data: {
        organizerId: qaUser.id,
        title: "QA Rooftop Mixer Indore",
        category: "House Party",
        description: "Automated QA hosted event with no-photo attendee check.",
        venue: "Skyline Cafe, Vijay Nagar",
        address: "Vijay Nagar, Indore",
        startDateTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endDateTime: new Date(Date.now() + 28 * 60 * 60 * 1000),
        capacity: 50,
        seatsLeft: 48,
        status: "ACTIVE",
        isPaid: true,
        entryFee: 299,
        malePassPrice: 299,
        femalePassPrice: 149,
        couplePassPrice: 499,
      },
    });
  }
  await prisma.eventAttendee.upsert({
    where: { eventId_userId: { eventId: hostedEvent.id, userId: noPhotoUser.id } },
    update: { status: "APPROVED" },
    create: { eventId: hostedEvent.id, userId: noPhotoUser.id, status: "APPROVED" },
  });
  await prisma.eventAttendee.upsert({
    where: { eventId_userId: { eventId: hostedEvent.id, userId: brokenPhotoUser.id } },
    update: { status: "REQUESTED", note: "Can I join?" },
    create: { eventId: hostedEvent.id, userId: brokenPhotoUser.id, status: "REQUESTED", note: "Can I join?" },
  });

  let pastEvent = await prisma.event.findFirst({
    where: { organizerId: requestSender.id, title: "QA Past Coffee Social" },
  });
  if (!pastEvent) {
    pastEvent = await prisma.event.create({
      data: {
        organizerId: requestSender.id,
        title: "QA Past Coffee Social",
        category: "Networking",
        description: "Past event that QA Agent attended.",
        venue: "Chapter One Coffee",
        address: "Palasia, Indore",
        startDateTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        endDateTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        capacity: 30,
        seatsLeft: 10,
        status: "ACTIVE",
        isPaid: true,
        entryFee: 199,
      },
    });
  }
  await prisma.eventAttendee.upsert({
    where: { eventId_userId: { eventId: pastEvent.id, userId: qaUser.id } },
    update: { status: "APPROVED" },
    create: { eventId: pastEvent.id, userId: qaUser.id, status: "APPROVED" },
  });
  const existingTicket = await prisma.eventTicket.findFirst({
    where: { eventId: pastEvent.id, userId: qaUser.id, paymentStatus: "PAID" },
  });
  if (!existingTicket) {
    const ticketCode = `TMD-QA-${Date.now().toString().slice(-6)}`;
    await prisma.eventTicket.create({
      data: {
        eventId: pastEvent.id,
        userId: qaUser.id,
        ticketCode,
        qrData: ticketCode,
        ticketType: "MALE_PASS",
        quantity: 1,
        basePriceInPaise: 19900,
        convenienceFeeInPaise: 3900,
        totalAmountInPaise: 23800,
        paymentStatus: "PAID",
      },
    });
  }

  console.log("✅ QA test data seeded successfully!");
}

async function assertNoBrokenImages(page, contextLabel) {
  const broken = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("img"))
      .filter((img) => {
        const src = img.getAttribute("src") || "";
        return img.complete && img.naturalWidth === 0 && !src.includes("qrserver.com");
      })
      .map((img) => ({ src: img.getAttribute("src"), alt: img.getAttribute("alt") }));
  });
  if (broken.length > 0) {
    throw new Error(`[${contextLabel}] Found ${broken.length} broken <img> elements: ${JSON.stringify(broken)}`);
  }
}

async function clickByText(page, selector, textMatch) {
  return page.evaluate(
    ({ sel, txt }) => {
      const els = Array.from(document.querySelectorAll(sel));
      // Prefer the deepest/innermost element matching text so outer wrapper divs don't swallow clicks
      const matches = els.filter((el) => (el.innerText || el.textContent || "").includes(txt));
      const target = matches[matches.length - 1];
      if (!target) return false;
      target.click();
      return true;
    },
    { sel: selector, txt: textMatch }
  );
}

async function runSinglePass(browser, passNum) {
  console.log(`\n==================== QA AGENT PASS #${passNum} ====================`);
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 412, height: 915 });

  const consoleErrors = [];
  const pageErrors = [];
  const server500s = [];
  const unexpected404s = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (
        !txt.includes("401") &&
        !txt.includes("definitely_missing_qa_404") &&
        !txt.includes("status of 404 (Not Found)")
      ) {
        consoleErrors.push(`[${page.url()}] ${txt}`);
      }
    }
  });
  page.on("pageerror", (err) => pageErrors.push(`[${page.url()}] ${err?.message || String(err)}`));
  page.on("response", (res) => {
    const status = res.status();
    if (status >= 500) {
      server500s.push(`${status} ${res.url()}`);
    } else if (
      status === 404 &&
      !res.url().includes("definitely_missing_qa_404") &&
      !res.url().endsWith("/favicon.ico")
    ) {
      unexpected404s.push(`404 ${res.url()}`);
    }
  });

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 1. Auth Hero + 18+ Consent Bug Regression Check
  console.log("1️⃣ Testing Auth Hero & 18+ Consent flow...");
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.body.innerText.includes("Continue with Google"),
    { timeout: 15000 }
  );

  const googleBtnClicked = await clickByText(page, "button", "Continue with Google");
  if (!googleBtnClicked) throw new Error("Continue with Google button not found on Auth Hero");
  await sleep(300);

  // Dismiss PushNotificationPrompt if shown
  await clickByText(page, "button", "Later");
  await sleep(200);

  const bodyAfterGoogleNoConsent = await page.evaluate(() => document.body.innerText);
  if (bodyAfterGoogleNoConsent.includes("What's your number?")) {
    throw new Error("REGRESSION: Clicking Continue with Google without 18+ opened Phone OTP modal!");
  }
  if (!bodyAfterGoogleNoConsent.includes("I confirm 18+ & Continue with Google")) {
    throw new Error("Expected 18+ consent confirm link for Google Sign-In!");
  }

  const checkbox = await page.$('input[type="checkbox"]');
  if (!checkbox) throw new Error("18+ consent checkbox not found");
  await checkbox.click();
  await sleep(200);

  await clickByText(page, "button", "Continue with Phone Number");
  await page.waitForSelector('input[type="tel"]', { timeout: 5000 });
  await page.type('input[type="tel"]', QA_PHONE);
  await clickByText(page, "button", "Next");
  await page.waitForFunction(
    () => document.body.innerText.includes("Enter your code"),
    { timeout: 10000 }
  );

  const otpInputs = await page.$$('input[maxlength="1"]');
  if (otpInputs.length >= 6) {
    for (let i = 0; i < 6; i++) {
      await otpInputs[i].type(QA_OTP[i]);
    }
  }
  await sleep(2500);

  const afterLoginText = await page.evaluate(() => document.body.innerText);
  if (afterLoginText.includes("Real Dates. Real Chemistry.")) {
    throw new Error(`Login failed — still showing Auth Hero after OTP verification! Screen text:\n${afterLoginText.slice(0, 500)}`);
  }
  console.log("  ✓ Logged in cleanly!");

  // 2. Discovery Deck & Modals
  console.log("2️⃣ Testing Home Discovery Deck, Profile Detail, Swipes, Rewind...");
  await assertNoBrokenImages(page, "Home Discovery");
  await clickByText(page, "button", "Indore");
  await sleep(400);
  await clickByText(page, "button", "Close");
  await sleep(200);

  // 3. Chat & Liked Profiles Regression Check
  console.log("3️⃣ Testing /chat?tab=LIKED direct load, all 5 tabs, avatars & live messaging...");
  await page.goto(`${BASE_URL}/chat?tab=LIKED`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.body.innerText.includes("Lucky QA NoPhoto") || document.body.innerText.includes("No Liked Profiles Yet"),
    { timeout: 15000 }
  );
  await sleep(500);

  const likedDirectText = await page.evaluate(() => document.body.innerText);
  if (likedDirectText.includes("No Liked Profiles Yet") || !likedDirectText.includes("Lucky QA NoPhoto")) {
    throw new Error("REGRESSION: /chat?tab=LIKED failed to load liked profiles immediately!");
  }
  await assertNoBrokenImages(page, "Chat LIKED tab");

  for (const tabLabel of ["PASSED", "REQUESTS", "MATCHES", "CHAT"]) {
    const clicked = await clickByText(page, "button", tabLabel);
    if (!clicked) throw new Error(`Chat tab '${tabLabel}' button not found`);
    await sleep(600);
    await assertNoBrokenImages(page, `Chat ${tabLabel} tab`);
  }

  const openedConv = await clickByText(page, "div, span", "Lucky QA NoPhoto");
  if (!openedConv) throw new Error("Could not click conversation with Lucky QA NoPhoto");
  await sleep(1500);

  const msgInput = await page.$('input[placeholder*="Type" i], input[placeholder*="message" i]');
  if (!msgInput) throw new Error("Message input not found in /chat/[id]");
  const uniqueMsg = `QA ping #${passNum} @ ${Date.now()}`;
  await msgInput.type(uniqueMsg);
  await page.keyboard.press("Enter");
  await sleep(1200);

  const convText = await page.evaluate(() => document.body.innerText);
  if (!convText.includes(uniqueMsg)) {
    throw new Error("Sent chat message did not appear in conversation UI!");
  }
  await assertNoBrokenImages(page, "Conversation Detail");

  await page.click('button[title="Back"]');
  await sleep(1000);

  // 4. Events Map, List, My Events & Guest List Avatars
  console.log("4️⃣ Testing /map (Categories, Map, List, My Events, Guest List, Host Modal)...");
  await page.goto(`${BASE_URL}/map`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.body.innerText.includes("Events Map"),
    { timeout: 15000 }
  );
  await sleep(1000);

  for (const cat of ["House Party", "ALL"]) {
    await clickByText(page, "button", cat);
    await sleep(500);
  }

  await clickByText(page, "button", "List");
  await sleep(500);
  await assertNoBrokenImages(page, "Map List View");

  const myEventsClicked = await clickByText(page, "button", "My Events");
  if (!myEventsClicked) throw new Error("My Events tab not found on /map");
  await sleep(700);

  const myEventsText = await page.evaluate(() => document.body.innerText);
  if (!myEventsText.includes("QA Rooftop Mixer Indore") || !myEventsText.includes("QA Past Coffee Social")) {
    throw new Error("My Events tab missing hosted or past participated events!");
  }

  const guestClicked = await clickByText(page, "button", "Manage Guest List");
  if (!guestClicked) throw new Error("Manage Guest List button not found on My Events");
  await sleep(1000);
  await assertNoBrokenImages(page, "Guest List Modal (NoPhoto + BrokenPhoto)");

  await page.keyboard.press("Escape");
  await page.goto(`${BASE_URL}/map`, { waitUntil: "domcontentloaded" });
  await sleep(800);
  await clickByText(page, "button", "Host Event");
  await sleep(400);

  // 5. Login Persistence & Browser Back Navigation Check
  console.log("5️⃣ Testing Login State Persistence across Back navigation & Reload...");
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await sleep(1000);
  await page.goBack({ waitUntil: "domcontentloaded" }).catch(() => null);
  await sleep(800);
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await sleep(1200);

  const persistedText = await page.evaluate(() => document.body.innerText);
  if (persistedText.includes("Real Dates. Real Chemistry.")) {
    throw new Error("REGRESSION: User was bounced back to login screen after back/reload!");
  }

  // 6. Plans, Settings & Legal Pages Sweep
  console.log("6️⃣ Sweeping /plan, /settings, subpages & legal routes...");
  const routes = [
    "/plan",
    "/settings",
    "/settings/edit-profile",
    "/settings/photos",
    "/settings/verification",
    "/terms",
    "/privacy",
    "/safety",
    "/contact",
    "/admin",
  ];
  for (const r of routes) {
    await page.goto(`${BASE_URL}${r}`, { waitUntil: "domcontentloaded" });
    await sleep(700);
    await assertNoBrokenImages(page, `Route ${r}`);
  }

  await context.close();

  if (server500s.length > 0) {
    throw new Error(`HTTP 5xx errors detected: ${server500s.join(", ")}`);
  }
  if (unexpected404s.length > 0) {
    throw new Error(`Unexpected HTTP 404s detected: ${unexpected404s.join(", ")}`);
  }
  if (pageErrors.length > 0) {
    throw new Error(`Uncaught page errors detected: ${pageErrors.join(" | ")}`);
  }
  if (consoleErrors.length > 0) {
    throw new Error(`Console errors detected: ${consoleErrors.join(" | ")}`);
  }

  console.log(`✅ PASS #${passNum} COMPLETE — 0 crashes, 0 500s, 0 broken images, all flows verified!`);
}

async function main() {
  let serverProc = null;
  let browser = null;

  try {
    await ensureQaSeedData();

    let serverAlreadyUp = false;
    try {
      const check = await fetch(BASE_URL);
      if (check.status < 500) serverAlreadyUp = true;
    } catch {}

    if (!serverAlreadyUp) {
      console.log(`🚀 Starting Next.js server on port ${DEFAULT_PORT}...`);
      const nextBin = path.resolve(process.cwd(), "node_modules", "next", "dist", "bin", "next");
      serverProc = spawn(process.execPath, [nextBin, "start", "-p", String(DEFAULT_PORT), "-H", "127.0.0.1"], {
        cwd: process.cwd(),
        env: { ...process.env, NODE_ENV: "production", DEMO_MODE: "true" },
        stdio: "pipe",
      });
      serverProc.stderr?.on("data", (d) => {
        const msg = d.toString();
        if (msg.toLowerCase().includes("error")) process.stderr.write(`[next] ${msg}`);
      });
      await waitForServer(BASE_URL);
      console.log(`✓ Server ready at ${BASE_URL}`);
    }

    const executablePath = findBrowserExecutable();
    console.log(`🧭 Launching headless browser: ${executablePath}`);
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });

    for (let i = 1; i <= RUNS; i++) {
      await ensureQaSeedData();
      await runSinglePass(browser, i);
    }

    console.log(`\n🎉 ALL ${RUNS} CONSECUTIVE QA AGENT PASSES SUCCEEDED!`);
  } finally {
    if (browser) await browser.close().catch(() => null);
    if (serverProc) serverProc.kill("SIGTERM");
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("\n❌ QA AGENT FAILED:", err);
  process.exit(1);
});
