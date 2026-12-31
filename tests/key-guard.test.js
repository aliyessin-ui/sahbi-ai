"use strict";
/* Key-paste guard: strong key shapes blocked locally before send. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "public/styles.css"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const i18n = fs.readFileSync(path.join(root, "public/i18n-dz.js"), "utf8") + fs.readFileSync(path.join(root, "public/i18n-ar.js"), "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok", n, "-", m); };

// Extract the real patterns from app.js and exercise them.
const block = app.match(/const KEY_PATTERNS = \[([\s\S]*?)\];/);
ok(block, "KEY_PATTERNS present in app.js");
const patterns = eval("[" + block[1] + "]");
const find = (text) => {
  for (const pattern of patterns) { const m = String(text).match(pattern); if (m) return m[0]; }
  return null;
};
const fake = (prefix, ch, len) => prefix + ch.repeat(len);
ok(find("my key is " + fake("sk-", "a", 24)), "detects sk- key shape");
ok(find(fake("sk-ant-", "b", 24)), "detects Anthropic shape");
ok(find(fake("sk-or-v1-", "c", 24)), "detects OpenRouter shape");
ok(find(fake("gsk_", "d", 24)), "detects Groq shape");
ok(find(fake("AIza", "e", 24)), "detects Google shape");
ok(find(fake("ghp_", "f", 24)), "detects GitHub token shape");
ok(find("-----BEGIN PRIVATE KEY-----"), "detects private key header");
ok(!find("لخّصلي هذا الدرس بالدارجة من فضلك"), "normal Darija task passes");
ok(!find("write code that reads process.env.API_KEY and sends a Bearer header"), "code about keys passes");
ok(!find("sk-short"), "short sk- fragment passes");
ok(!find("the word task-force and risk-management"), "ordinary hyphenated words pass");

// Wiring: warning UI, move/remove/clear, guard runs before the API call.
ok(html.includes('id="key-warning"') && html.includes("hidden"), "warning box hidden by default");
ok(html.includes('id="key-warning-move"') && html.includes('id="key-warning-remove"'), "move/remove actions present");
ok(html.includes('id="byok-clear"') && html.includes("never stored"), "clear-key button + never-stored note");
ok(app.includes("if (guardPastedKey()) return;"), "runAgent blocked by guard");
ok(app.indexOf("if (guardPastedKey()) return;") < app.indexOf('apiFetch("/api/chat"'), "guard runs before /api/chat");
ok(app.includes("els.byokKey.value = found"), "move puts key in API key field");
ok(css.includes(".key-warning{") && css.includes("min-height:44px"), "warning styled, 44px actions");
ok(i18n.includes("حوّلو لخانة API key") && i18n.includes("امسح المفتاح درك"), "Darija translations present");
console.log(n + " key-guard assertions passed");
