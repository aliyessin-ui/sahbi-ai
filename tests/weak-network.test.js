"use strict";
/* Weak network: draft autosave + offline queue, no key saved. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const i18n = fs.readFileSync(path.join(root, "public/i18n-dz.js"), "utf8") + fs.readFileSync(path.join(root, "public/i18n-ar.js"), "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok", n, "-", m); };

const block = app.match(/function queueTask\(list, entry\) \{[\s\S]*?\n\}/);
ok(block, "queueTask present");
const queueTask = eval("(" + block[0] + ")");
let q = queueTask([], { agent: "chat", prompt: "a" });
q = queueTask(q, { agent: "chat", prompt: "a" });
ok(q.length === 1, "same agent+prompt deduplicated");
q = queueTask(q, { agent: "coding", prompt: "a" });
ok(q.length === 2, "different agent kept");
for (let i = 0; i < 8; i++) q = queueTask(q, { agent: "chat", prompt: "p" + i });
ok(q.length === 5 && q[q.length - 1].prompt === "p7", "queue capped at 5, newest kept");

ok(html.includes('id="queue-banner"') && html.includes('id="queue-send"') && html.includes('id="queue-clear"'), "queue banner with send/clear");
ok(app.includes("navigator.onLine === false"), "offline check before sending");
ok(app.indexOf("navigator.onLine === false") < app.indexOf('apiFetch("/api/chat"'), "queue branch runs before /api/chat");
ok(app.includes("sahbi-ai-draft-v1") && app.includes("Draft restored from this device."), "draft autosave + restore");
ok(app.includes("findPastedKey(text)") && app.includes("localStorage.removeItem(DRAFT_KEY)"), "draft never saved with a pasted key");
const entryBlock = app.match(/const entry = \{[\s\S]*?\};/)[0];
ok(!/apiKey|byok/i.test(entryBlock), "queued entry never contains the API key");
ok(app.includes('window.addEventListener("online"') && app.includes('window.addEventListener("offline"'), "online/offline listeners");
ok(app.includes("may or may not have reached the server"), "mid-request loss warns, no auto-retry");
ok(i18n.includes("ابعث درك") && i18n.includes("مسودتك محفوظة"), "Darija strings present");
console.log(n + " weak-network assertions passed");
