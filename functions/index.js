const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");
admin.initializeApp();

const SITE = "https://dailytrack-planner.web.app";
const TZ = "Asia/Kolkata";
const GMAIL_USER = defineSecret("GMAIL_USER");
const GMAIL_PASS = defineSecret("GMAIL_APP_PASSWORD");
const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mins = t => { const [a, b] = String(t).split(":").map(Number); return a * 60 + b; };

// Every 5 minutes: email each user about THEIR OWN tasks that just started and are not Done.
exports.sendLiveTaskEmails = onSchedule(
  { schedule: "every 5 minutes", timeZone: TZ, secrets: [GMAIL_USER, GMAIL_PASS] },
  async () => {
    const db = admin.firestore(), now = new Date();
    const date = now.toLocaleDateString("en-CA", { timeZone: TZ });
    const cur = mins(now.toLocaleTimeString("en-GB", { timeZone: TZ, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }));
    const snap = await db.collectionGroup("tasks").where("date", "==", date).get();
    const live = snap.docs.filter(d => {
      const t = d.data(); if (t.emailedAt || t.status === "done") return false;
      const s = mins(t.startTime), e = mins(t.deadline || "23:59");
      return s <= cur && cur < Math.min(s + 30, e);
    });
    if (!live.length) return;
    const byUser = {};
    live.forEach(d => (byUser[d.ref.parent.parent.id] = byUser[d.ref.parent.parent.id] || []).push(d));
    const mail = nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER.value(), pass: GMAIL_PASS.value() } });
    for (const [uid, docs] of Object.entries(byUser)) {
      const u = (await db.doc(`users/${uid}`).get()).data();
      if (u && u.email && !u.emailOptOut && u.accountStatus !== "deactivated") {
        const todo = docs.map(d => d.data());
        try {
          await mail.sendMail({
            from: `DailyTrack <${GMAIL_USER.value()}>`, to: u.email,
            subject: `⏰ Now live: ${todo.map(t => t.title).join(", ")}`,
            html: `<h2>⏰ Your work is live now</h2>` + todo.map(t => `<p><b>${esc(t.title)}</b> (${esc(t.category)})<br>${esc(t.startTime)} – ${esc(t.deadline)}<br>${esc(t.description)}</p>`).join("") +
              `<p><a href="${SITE}">Open DailyTrack</a> and mark it Done when finished.</p>`
          });
        } catch (e) { console.error("mail failed", u.email, e.message); }
      }
    }
    await Promise.all(live.map(d => d.ref.update({ emailedAt: admin.firestore.FieldValue.serverTimestamp() })));
  }
);
