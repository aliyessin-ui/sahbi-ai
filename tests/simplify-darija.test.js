"use strict";
/* Simplify in Darija: prompt builder + wiring, no auto-run. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const i18n = fs.readFileSync(path.join(root, "public/i18n-dz.js"), "utf8") + fs.readFileSync(path.join(root, "public/i18n-ar.js"), "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok", n, "-", m); };

// Extract and exercise the real prompt builder.
const block = app.match(/function buildSimplifyPrompt\(task\) \{[\s\S]*?\n\}/);
ok(block, "buildSimplifyPrompt present");
const buildSimplifyPrompt = eval("(" + block[0] + ")");
const fromResult = buildSimplifyPrompt({ result: "Photosynthesis converts light into energy.", error: "" });
ok(fromResult.includes("بالدارجة الجزائرية البسيطة") && fromResult.includes("Photosynthesis"), "result prompt asks simple Darija, keeps source");
ok(fromResult.includes("ما تزيد حتى معلومة جديدة"), "no-new-facts rule in prompt");
const fromError = buildSimplifyPrompt({ result: "", error: "HTTP 401 Unauthorized" });
ok(fromError.includes("اشرحلي هذا الخطأ") && fromError.includes("خطوة بخطوة") && fromError.includes("401"), "error prompt explains step by step");
ok(buildSimplifyPrompt({ result: "", error: "" }) === "", "empty task gives empty prompt");
ok(buildSimplifyPrompt(null) === "", "no task gives empty prompt");
const long = buildSimplifyPrompt({ result: "x".repeat(20000), error: "" });
ok(long.length <= 7900 && long.includes("النص مقصوص هنا"), "long result truncated with honest note");

// Wiring: button, explicit tap only, chat agent, guard still in path.
ok(html.includes('id="simplify-darija"') && html.includes("Simplify in Darija"), "button in result panel");
ok(app.includes('els.simplifyDarija.addEventListener("click"'), "runs only on explicit tap");
ok(app.includes('selectAgent("chat")') && app.includes("await runAgent()"), "uses Chat agent via runAgent (key guard applies)");
ok(app.includes("els.simplifyDarija.disabled = true"), "button disabled while running");
ok(i18n.includes('"Simplify in Darija"') && i18n.includes("بسّطها بالدارجة"), "Darija label translated");
console.log(n + " simplify-darija assertions passed");
