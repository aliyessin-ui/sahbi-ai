"use strict";
// Deferred save: usage counters coalesce; durable save/flush semantics.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { createDeferredSave } = require("../lib/deferred-save");
const { createJsonStore } = require("../lib/store");
let passed = 0;
function ok(cond, name) { if (!cond) throw new Error(`FAIL: ${name}`); passed++; console.log(`ok ${passed} - ${name}`); }

(async () => {
  let saves = 0;
  const d = createDeferredSave(() => { saves++; }, 30);
  d.schedule(); d.schedule(); d.schedule();
  ok(saves === 0 && d.pending(), "coalesced: no immediate write");
  await new Promise((r) => setTimeout(r, 60));
  ok(saves === 1 && !d.pending(), "one write after delay");
  d.schedule();
  ok(d.flush() === true && saves === 2, "flush writes now");
  ok(d.flush() === false && saves === 2, "second flush is a no-op");
  d.schedule(); d.clear();
  await new Promise((r) => setTimeout(r, 60));
  ok(saves === 2, "clear cancels pending (durable save covered it)");

  // JSON adapter: deferred counter change not on disk until flush;
  // durable save() writes immediately and cancels pending.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sahbi-deferred-"));
  try {
    const dataFile = path.join(tmp, "store.json");
    const store = createJsonStore({ dataFile, fallbackFile: path.join(tmp, "fallback.json") });
    const state = store.load();
    state.users.push({ id: "u1", email: "a@example.com", usage: { dayCount: 1 } });
    store.save();
    state.users[0].usage.dayCount = 2;
    store.saveDeferred(); store.saveDeferred();
    ok(!fs.readFileSync(dataFile, "utf8").includes('"dayCount": 2'), "deferred counter not yet on disk");
    store.flushDeferred();
    ok(fs.readFileSync(dataFile, "utf8").includes('"dayCount": 2'), "flush persists counter");
    state.users[0].usage.dayCount = 3;
    store.saveDeferred();
    state.users.push({ id: "u2", email: "b@example.com" });
    store.save(); // durable: covers pending counter too
    const raw = fs.readFileSync(dataFile, "utf8");
    ok(raw.includes('"dayCount": 3') && raw.includes("b@example.com"), "durable save persists everything immediately");
  } finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }

  // Server wiring: only reserve/refund use deferred; shutdown flushes.
  const server = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
  ok((server.match(/saveStoreDeferred\(\)/g) || []).length === 5, "deferred used by reserve/refund + definition only");
  ok(server.includes("flushDeferred"), "shutdown flushes deferred counters");
  console.log(`deferred-save: ${passed} assertions passed`);
})().catch((e) => { console.error(e); process.exit(1); });
