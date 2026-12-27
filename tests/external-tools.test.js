"use strict";
// External-tools integration: local provider presets (Magnitude/Strata),
// MCP fill presets, sahbi-ui allowlist renderer, docs. No network.
const assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
let passed = 0;
function ok(cond, name) { assert.ok(cond, name); passed++; console.log(`ok ${passed} - ${name}`); }
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// ---- Providers: opt-in by model env, key optional ----
const ENVS = ["OLLAMA_MODEL", "MAGNITUDE_MODEL", "MAGNITUDE_BASE_URL", "MAGNITUDE_API_KEY",
  "STRATA_MODEL", "STRATA_BASE_URL", "STRATA_API_KEY"];
const saved = Object.fromEntries(ENVS.map((k) => [k, process.env[k]]));
ENVS.forEach((k) => delete process.env[k]);
try {
  const { getProviders, getConnectorStatus, PROVIDER_DEFS } = require("../lib/providers.js");
  const byId = (list, id) => list.find((p) => p.id === id);
  let providers = getProviders();
  ok(providers.length === 10, "10 providers total");
  for (const [id, base] of [["magnitude", "http://127.0.0.1:10100/inference/v1"],
                            ["strata", "http://127.0.0.1:8080/v1"],
                            ["ollama", "http://127.0.0.1:11434/v1"]]) {
    const p = byId(providers, id);
    ok(p && p.local === true && p.configured === false && p.baseUrl === base && p.apiKey === "",
      `${id}: local, unconfigured without model env, default base, empty key`);
  }
  ok(byId(PROVIDER_DEFS, "magnitude").keyEnv === "MAGNITUDE_API_KEY" &&
     byId(PROVIDER_DEFS, "strata").keyEnv === "STRATA_API_KEY", "optional key envs named");
  ok(/network/.test(byId(providers, "magnitude").hint) &&
     /32 GB/.test(byId(providers, "strata").hint) && /70 GB/.test(byId(providers, "strata").hint),
    "honest hints: network key warning + Strata hardware");

  process.env.MAGNITUDE_API_KEY = "test-key";
  ok(byId(getProviders(), "magnitude").configured === false, "key alone does not enable Magnitude");
  process.env.MAGNITUDE_MODEL = "mag-model";
  let mag = byId(getProviders(), "magnitude");
  ok(mag.configured === true && mag.defaultModel === "mag-model" && mag.apiKey === "test-key",
    "Magnitude configured by model env, key passed through");
  delete process.env.MAGNITUDE_API_KEY;
  mag = byId(getProviders(), "magnitude");
  ok(mag.configured === true && mag.apiKey === "", "Magnitude works with empty key (local)");
  process.env.STRATA_MODEL = "strata-model";
  process.env.STRATA_BASE_URL = "http://127.0.0.1:9999/v1/";
  const strata = byId(getProviders(), "strata");
  ok(strata.configured === true && strata.baseUrl === "http://127.0.0.1:9999/v1" && strata.apiKey === "",
    "Strata configured by model env, base override cleaned, empty key");
  delete process.env.MAGNITUDE_MODEL; delete process.env.STRATA_MODEL;
  const status = getConnectorStatus("test");
  ok(["magnitude", "strata"].every((id) => {
    const p = byId(status.providers, id);
    return p && p.local === true && p.configured === false;
  }), "connector status lists magnitude/strata local + unconfigured");
} finally {
  ENVS.forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
}

// ---- MCP presets ----
const UI = require("../public/mcp.js");
ok(Array.isArray(UI.MCP_PRESETS) && UI.MCP_PRESETS.length === 4, "4 MCP presets exported");
const preset = (id) => UI.MCP_PRESETS.find((p) => p.id === id);
ok(preset("hindsight").url === "http://127.0.0.1:8888/mcp/{bank_id}/", "hindsight preset URL");
ok(preset("mcp-toolbox").url === "http://127.0.0.1:5000/mcp", "mcp-toolbox preset URL");
ok(preset("freefall").url === "http://127.0.0.1:8766/mcp", "freefall preset URL");
ok(preset("langbot").url === "http://127.0.0.1:5300/mcp", "langbot preset URL");
ok(UI.MCP_PRESETS.every((p) => p.id && p.name && p.url && p.note.includes("MCP_ALLOW_LOCAL")),
  "every preset: id/name/url + loopback warning");
ok(/NO auth by default/.test(preset("hindsight").note) && /Memory Defense/.test(preset("hindsight").note) &&
   /recall\/retain/.test(preset("hindsight").note), "hindsight note: auth + Memory Defense + recall/retain");
ok(/execute_sql/.test(preset("mcp-toolbox").note) && /SELECT-only/.test(preset("mcp-toolbox").note),
  "toolbox note: no execute_sql, SELECT-only");
ok(/FREEFALL_MCP_TOKEN/.test(preset("freefall").note) && /never expose/i.test(preset("freefall").note) &&
   /observe\/decide/.test(preset("freefall").note), "freefall note: token, never public, observe first");
ok(/telemetry/i.test(preset("langbot").note) && /scoped API key/.test(preset("langbot").note) &&
   /Discord/.test(preset("langbot").note), "langbot note: telemetry off, scoped key, channels");
ok(!/telegram/i.test(JSON.stringify(UI.MCP_PRESETS)) && !/telegram/i.test(read("public/mcp.js")) &&
   !/telegram/i.test(read("docs/EXTERNAL-TOOLS.md")), "no Telegram presented anywhere in presets/docs");

// ---- sahbi-ui parser ----
const O = require("../public/openui.js");
const good = O.parseSpec(JSON.stringify({ components: [
  { type: "heading", text: "Summary" },
  { type: "text", text: "All good." },
  { type: "stat", label: "Tasks", value: 12 },
  { type: "list", items: ["one", "two"] },
  { type: "link", label: "Site", url: "https://example.com/x" },
  { type: "card", title: "Card", children: [{ type: "text", text: "inside" }] },
] }));
ok(good && good.components.length === 6 && good.components[2].value === "12" &&
   good.components[5].children.length === 1, "valid spec with all component types accepted");
const rejects = [
  ["not json", "invalid JSON"],
  [JSON.stringify({ components: [] }), "empty components"],
  [JSON.stringify({ components: [{ type: "heading", text: "x" }], extra: 1 }), "extra top-level field"],
  [JSON.stringify({ components: [{ type: "iframe", src: "https://example.com" }] }), "unknown type"],
  [JSON.stringify({ components: [{ type: "text", text: "<script>alert(1)</script>", onclick: "x" }] }), "extra dangerous field"],
  [JSON.stringify({ components: [{ type: "link", label: "x", url: "javascript:alert(1)" }] }), "javascript: URL"],
  [JSON.stringify({ components: [{ type: "link", label: "x", url: "http://example.com" }] }), "http link"],
  [JSON.stringify({ components: [{ type: "link", label: "x", url: "data:text/html,hi" }] }), "data: URL"],
  [JSON.stringify({ components: [{ type: "link", label: "x", url: "https://user:pass@example.com" }] }), "link credentials"],
  [JSON.stringify({ components: [{ type: "card", title: "a", children: [{ type: "card", title: "b" }] }] }), "nested card"],
  [JSON.stringify({ components: Array.from({ length: 31 }, () => ({ type: "text", text: "x" })) }), "over 30 components"],
  [JSON.stringify({ components: [{ type: "list", items: Array.from({ length: 21 }, () => "x") }] }), "over 20 items"],
  [JSON.stringify({ components: [{ type: "heading", text: "x".repeat(201) }] }), "overlong heading"],
  [JSON.stringify({ components: [{ type: "stat", label: "x" }] }), "missing stat value"],
  [JSON.stringify({ components: [{ type: "text", text: "   " }] }), "blank text"],
];
for (const [input, name] of rejects) ok(O.parseSpec(input) === null, `rejects ${name}`);
ok(O.parseSpec({ components: [{ type: "text", text: "<img src=x onerror=alert(1)>" }] })
    .components[0].text.includes("<img"), "markup kept as inert text, not stripped/executed");

// Renderer with a fake DOM: textContent only, safe link attrs.
function fakeEl(tag) {
  return { tag, children: [], attrs: {}, className: "", textContent: "",
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; } };
}
const rendered = O.render(good, { createElement: fakeEl });
ok(rendered && rendered.className === "sahbi-ui" && rendered.children.length === 6,
  "renderer builds sahbi-ui root with children");
const link = rendered.children[4];
ok(link.tag === "a" && link.href === "https://example.com/x" &&
   link.rel === "noopener noreferrer" && link.textContent === "Site", "renderer link is https + noopener");
ok(!/\.innerHTML\s*=/.test(read("public/openui.js")), "openui.js never assigns innerHTML");
ok(O.render({ components: [{ type: "nope" }] }, { createElement: fakeEl }) === null,
  "renderer refuses invalid spec");

// ---- Wiring: HTML, app, prompts, i18n, env example, SW ----
const html = read("public/index.html");
ok(html.includes('id="mcp-preset"') && html.includes('id="mcp-preset-fill"') &&
   html.includes('id="mcp-preset-note"'), "index.html has preset select/fill/note");
ok(html.indexOf("/openui.js") > -1 && html.indexOf("/openui.js") < html.indexOf("/app.js"),
  "openui.js loads before app.js");
const app = read("public/app.js");
ok(app.includes('"sahbi-ui"') && app.includes("SahbiOpenUi.parseSpec"), "renderResult wires sahbi-ui fence");
const { AGENT_PROMPTS } = require("../lib/prompts.js");
ok(AGENT_PROMPTS.chat.includes("sahbi-ui") && AGENT_PROMPTS.coding.includes("sahbi-ui") &&
   AGENT_PROMPTS.chat.includes("Never emit HTML"), "chat+coding prompts carry sahbi-ui rule");
const i18n = read("public/i18n.js");
for (const key of ["Preset (self-hosted tools)", "Choose a preset…", "Fill preset",
                   "Magnitude (local)", "Strata (local)"]) {
  ok(i18n.includes(`"${key}"`), `i18n has "${key}"`);
}
const envExample = read(".env.example");
ok(["MAGNITUDE_MODEL", "MAGNITUDE_BASE_URL", "MAGNITUDE_API_KEY",
    "STRATA_MODEL", "STRATA_BASE_URL", "STRATA_API_KEY"].every((v) => envExample.includes(v)),
  ".env.example documents magnitude/strata vars");
const sw = read("public/sw.js");
ok(sw.includes('"/openui.js"') && sw.includes('SHELL_VERSION = "v13"'), "SW shell includes openui.js, v13");

// ---- Docs cover all 8 tools ----
const docs = read("docs/EXTERNAL-TOOLS.md"), readme = read("README.md"),
  changelog = read("CHANGELOG.md"), notice = read("NOTICE.md");
for (const name of ["Orca", "Freefall", "Strata", "OpenUI", "LangBot", "Hindsight", "Magnitude", "MCP Toolbox"]) {
  ok(docs.includes(name) && readme.includes(name) && changelog.includes(name) && notice.includes(name),
    `docs/README/CHANGELOG/NOTICE mention ${name}`);
}
ok(readme.includes("docs/EXTERNAL-TOOLS.md"), "README links external-tools doc");
for (const needle of ["StablyAI/orca", "walidboulanouar/freefall", "Niko1221/Strata",
                      "wandb/openui", "thesysdev/openui", "langbot-app/LangBot",
                      "hindsightai/hindsight", "magnitudedev/magnitude", "googleapis/mcp-toolbox",
                      "Apache-2.0", "MIT", "XSS", "execute_sql", "Memory Defense",
                      "telemetry", "scoped", "MCP_ALLOW_LOCAL", "WEBHOOK_URL"]) {
  ok(docs.includes(needle), `doc covers ${needle}`);
}
ok(/browser-agent is stale/.test(docs) && /dev-only/.test(docs) && /Pattern only/.test(docs),
  "doc verdicts: magnitude browser-agent rejected, orca dev-only, openui pattern only");

console.log(`external-tools: ${passed} assertions passed`);
