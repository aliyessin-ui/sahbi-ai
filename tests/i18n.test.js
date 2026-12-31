"use strict";
// UI languages: per-language packs, completeness, switcher/RTL markers.
// Split proof: ar + dz packs carry identical key sets (837 keys at
// split time), every value non-empty — no translation lost in split.
const fs = require("node:fs"), path = require("node:path");
let passed = 0;
function ok(cond, name) { if (!cond) throw new Error(`FAIL: ${name}`); passed++; console.log(`ok ${passed} - ${name}`); }
const root = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(root, "public/i18n.js"), "utf8");
const boot = fs.readFileSync(path.join(root, "public/i18n-boot.js"), "utf8");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "public/styles.css"), "utf8");
const sw = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
function pack(lang) {
  const src = fs.readFileSync(path.join(root, `public/i18n-${lang}.js`), "utf8");
  const m = src.match(new RegExp(`SahbiI18nPacks\\.${lang} = (\\{[\\s\\S]*\\});`));
  ok(!!m, `${lang} pack present`);
  return { dict: JSON.parse(m[1]), bytes: Buffer.byteLength(src) };
}
const ar = pack("ar"), dz = pack("dz");
const arKeys = Object.keys(ar.dict).sort(), dzKeys = Object.keys(dz.dict).sort();
ok(arKeys.length >= 700, `dictionary has ${arKeys.length} strings`);
ok(JSON.stringify(arKeys) === JSON.stringify(dzKeys), "ar/dz key sets identical (no translation lost)");
ok(arKeys.every((k) => ar.dict[k].trim() && dz.dict[k].trim()), "every key has Arabic + Darija");
ok(ar.dict["New task"] !== "New task" && dz.dict["New task"] !== "New task", "core strings translated");
ok(Buffer.byteLength(core) < 10000, `i18n core small (${Buffer.byteLength(core)} bytes)`);
ok(ar.bytes < 90000 && dz.bytes < 90000, `each pack < 90KB (ar ${ar.bytes}, dz ${dz.bytes}) vs old combined 132586`);
ok(boot.includes("sahbi-ui-lang") && boot.includes("i18n-") && boot.includes('indexOf("ar")'), "boot loads only active pack, ar default");
ok(core.includes("loadPack") && core.includes('current = "en"'), "switch lazy-loads pack, honest English fallback");
ok(html.includes('data-ui-lang="en"') && html.includes('data-ui-lang="ar"') && html.includes('data-ui-lang="dz"'), "switcher EN/AR/DZ");
ok(html.indexOf("/i18n-boot.js") !== -1 && html.indexOf("/i18n-boot.js") < html.indexOf("/i18n.js"), "boot before core in HTML");
ok(core.includes("sahbi-ui-lang") && core.includes("localStorage"), "choice persisted");
ok(core.includes('dir: "rtl"') && core.includes("ar-DZ"), "RTL for Arabic/Darija");
ok(core.includes("#result-body"), "agent/user content excluded");
ok(css.includes('[dir="rtl"]'), "RTL CSS rules");
ok(sw.includes('"/i18n-boot.js"') && sw.includes('"/i18n.js"') && sw.includes('SHELL_VERSION = "v16"'), "SW shell includes boot+core, bumped");
ok(sw.includes("CACHEABLE_PATHS") && sw.includes('"/i18n-ar.js"') && !/SHELL = \[[^\]]*i18n-ar/.test(sw), "packs cached on fetch, not precached");
console.log(`i18n: ${passed} assertions passed`);
