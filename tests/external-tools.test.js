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
const ENVS = ["OLLAMA_MODEL", "OLLAMA_CLOUD_API_KEY", "OLLAMA_CLOUD_MODEL", "OLLAMA_CLOUD_BASE_URL",
  "MAGNITUDE_MODEL", "MAGNITUDE_BASE_URL", "MAGNITUDE_API_KEY",
  "STRATA_MODEL", "STRATA_BASE_URL", "STRATA_API_KEY"];
const saved = Object.fromEntries(ENVS.map((k) => [k, process.env[k]]));
ENVS.forEach((k) => delete process.env[k]);
try {
  const { getProviders, getConnectorStatus, PROVIDER_DEFS } = require("../lib/providers.js");
  const byId = (list, id) => list.find((p) => p.id === id);
  let providers = getProviders();
  ok(providers.length === 11, "11 providers total");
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
  // Ollama Cloud: separate cloud preset, Bearer key required.
  let cloud = byId(getProviders(), "ollama-cloud");
  ok(cloud && !cloud.local && cloud.configured === false &&
     cloud.baseUrl === "https://ollama.com/v1" && cloud.apiKey === "",
    "ollama-cloud: not local, unconfigured without key, default base");
  ok(byId(PROVIDER_DEFS, "ollama-cloud").keyEnv === "OLLAMA_CLOUD_API_KEY" &&
     byId(PROVIDER_DEFS, "ollama-cloud").modelEnv === "OLLAMA_CLOUD_MODEL" &&
     /verification/.test(cloud.hint) && /no account/.test(cloud.hint),
    "ollama-cloud: key/model envs + honest signup hint");
  process.env.OLLAMA_CLOUD_MODEL = "cloud-model";
  ok(byId(getProviders(), "ollama-cloud").configured === false,
    "ollama-cloud: model alone does not enable it (key required)");
  process.env.OLLAMA_CLOUD_API_KEY = "test-cloud-key";
  cloud = byId(getProviders(), "ollama-cloud");
  ok(cloud.configured === true && cloud.defaultModel === "cloud-model" &&
     cloud.apiKey === "test-cloud-key", "ollama-cloud: configured by key, model passed through");
  delete process.env.OLLAMA_CLOUD_API_KEY; delete process.env.OLLAMA_CLOUD_MODEL;
  ok(/11434/.test(byId(getProviders(), "ollama").hint),
    "local ollama hint: never expose 11434");
  delete process.env.MAGNITUDE_MODEL; delete process.env.STRATA_MODEL;
  const status = getConnectorStatus("test");
  ok(byId(status.providers, "ollama-cloud").configured === false &&
     !byId(status.providers, "ollama-cloud").local,
    "connector status lists ollama-cloud cloud + unconfigured");
  ok(["magnitude", "strata"].every((id) => {
    const p = byId(status.providers, id);
    return p && p.local === true && p.configured === false;
  }), "connector status lists magnitude/strata local + unconfigured");
} finally {
  ENVS.forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
}

// ---- MCP presets ----
const UI = require("../public/mcp.js");
ok(Array.isArray(UI.MCP_PRESETS) && UI.MCP_PRESETS.length === 8, "8 MCP presets exported");
const preset = (id) => UI.MCP_PRESETS.find((p) => p.id === id);
ok(preset("hindsight").url === "http://127.0.0.1:8888/mcp/{bank_id}/", "hindsight preset URL");
ok(preset("mcp-toolbox").url === "http://127.0.0.1:5000/mcp", "mcp-toolbox preset URL");
ok(preset("freefall").url === "http://127.0.0.1:8766/mcp", "freefall preset URL");
ok(preset("langbot").url === "http://127.0.0.1:5300/mcp", "langbot preset URL");
ok(UI.MCP_PRESETS.every((p) => p.id && p.name && p.url && p.note),
  "every preset: id/name/url/note");
ok(UI.MCP_PRESETS.filter((p) => p.url.startsWith("http://127.0.0.1"))
    .every((p) => p.note.includes("MCP_ALLOW_LOCAL")),
  "every loopback preset carries the MCP_ALLOW_LOCAL warning");
ok(preset("dify").url === "https://your-dify.example/…" &&
   /full per-app MCP Server URL/.test(preset("dify").note) &&
   /itself as a credential/.test(preset("dify").note) &&
   /regenerate/.test(preset("dify").note) && /quota/.test(preset("dify").note) &&
   /does not host Dify/.test(preset("dify").note),
  "dify preset: paste full URL, URL is credential, quota, not hosted");
ok(preset("comfyui-cloud").url === "https://cloud.comfy.org/mcp" &&
   /subscription/.test(preset("comfyui-cloud").note) &&
   /credits/.test(preset("comfyui-cloud").note) &&
   /8188/.test(preset("comfyui-cloud").note),
  "comfyui preset: cloud MCP URL, account/credits, local no-auth warning");
ok(preset("n8n").url === "https://your-n8n.example/mcp/{path}" &&
   /None by default/.test(preset("n8n").note) &&
   /Bearer\/Header/.test(preset("n8n").note) &&
   /N8N_DIAGNOSTICS_ENABLED=false/.test(preset("n8n").note) &&
   /does not include or host n8n/.test(preset("n8n").note),
  "n8n preset: template URL, auth None default, telemetry off, own instance");
ok(preset("ragflow").url === "http://127.0.0.1:9380/api/v1/mcp" &&
   preset("ragflow").name === "RAGFlow (documents)" &&
   /16 GB/.test(preset("ragflow").note) && /acts as your account/.test(preset("ragflow").note) &&
   /read-only/.test(preset("ragflow").note) && /9381/.test(preset("ragflow").note) &&
   /MCP_ALLOW_LOCAL/.test(preset("ragflow").note),
  "ragflow preset: loopback URL, hardware, key=account, read-only, no admin port");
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
const i18n = read("public/i18n-ar.js") + read("public/i18n-dz.js");
for (const key of ["Preset (self-hosted tools)", "Choose a preset…", "Fill preset",
                   "Magnitude (local)", "Strata (local)", "Ollama Cloud"]) {
  ok(i18n.includes(`"${key}"`), `i18n has "${key}"`);
}
const envExample = read(".env.example");
ok(["MAGNITUDE_MODEL", "MAGNITUDE_BASE_URL", "MAGNITUDE_API_KEY",
    "STRATA_MODEL", "STRATA_BASE_URL", "STRATA_API_KEY",
    "OLLAMA_CLOUD_API_KEY", "OLLAMA_CLOUD_MODEL", "OLLAMA_CLOUD_BASE_URL",
    "LANGFUSE_ENABLED", "LANGFUSE_BASE_URL", "LANGFUSE_PUBLIC_KEY",
    "LANGFUSE_SECRET_KEY"].every((v) => envExample.includes(v)),
  ".env.example documents magnitude/strata/ollama-cloud/langfuse vars");
const sw = read("public/sw.js");
ok(sw.includes('"/openui.js"') && sw.includes('SHELL_VERSION = "v16"'), "SW shell includes openui.js, v16");

// ---- Docs cover all 15 tools ----
const docs = read("docs/EXTERNAL-TOOLS.md"), readme = read("README.md"),
  changelog = read("CHANGELOG.md"), notice = read("NOTICE.md");
for (const name of ["Orca", "Freefall", "Strata", "OpenUI", "LangBot", "Hindsight", "Magnitude", "MCP Toolbox",
                    "OpenHands", "Dify", "Ollama", "ComfyUI", "n8n", "Langfuse", "RAGFlow"]) {
  ok(docs.includes(name) && readme.includes(name) && changelog.includes(name) && notice.includes(name),
    `docs/README/CHANGELOG/NOTICE mention ${name}`);
}
ok(readme.includes("docs/EXTERNAL-TOOLS.md"), "README links external-tools doc");
for (const needle of ["StablyAI/orca", "walidboulanouar/freefall", "Niko1221/Strata",
                      "wandb/openui", "thesysdev/openui", "langbot-app/LangBot",
                      "hindsightai/hindsight", "magnitudedev/magnitude", "googleapis/mcp-toolbox",
                      "Apache-2.0", "MIT", "XSS", "execute_sql", "Memory Defense",
                      "telemetry", "scoped", "MCP_ALLOW_LOCAL", "WEBHOOK_URL",
                      "All-Hands-AI/OpenHands", "langgenius/dify", "ollama/ollama",
                      "comfyanonymous/ComfyUI", "n8n-io/n8n", "langfuse/langfuse",
                      "infiniflow/ragflow", "GPL-3.0", "Sustainable Use License",
                      "modified Apache-2.0", "AGENT_CANVAS_DISABLE_TELEMETRY=1",
                      "/v1/chat-messages", "/v1/workflows/run", "https://ollama.com/v1",
                      "https://cloud.comfy.org/mcp", "POST /prompt",
                      "N8N_DIAGNOSTICS_ENABLED=false", "/webhook/{path}",
                      "LANGFUSE_ENABLED=true", "/api/public/otel/v1/traces",
                      "9380/api/v1/mcp", "BM25"]) {
  ok(docs.includes(needle), `doc covers ${needle}`);
}
ok(/browser-agent is stale/.test(docs) && /dev-only/.test(docs) && /Pattern only/.test(docs),
  "doc verdicts: magnitude browser-agent rejected, orca dev-only, openui pattern only");
ok(/Fifteen tools/.test(docs) && /## 15\. RAGFlow/.test(docs) &&
   /Never sent: prompt or\s+completion content/.test(docs) &&
   /BYOK calls are not traced/.test(docs) &&
   /future\s+candidate/.test(docs) && /not OSI/.test(docs),
  "doc: 15 tools, langfuse metadata-only/BYOK, comfy future, n8n licence");
ok(!/instagram/i.test(JSON.stringify(UI.MCP_PRESETS)),
  "no Instagram in presets");
const serverSrc = read("server.js");
ok(serverSrc.includes('require("./lib/langfuse")') &&
   /if \(provider\.byok\) return;/.test(serverSrc),
  "server wires langfuse hook, BYOK calls skipped");

// ---- Langfuse tracer: off by default, metadata only, fail-silent ----
(async () => {
  const http = require("node:http");
  const { createLangfuseTracer, langfuseConfig } = require("../lib/langfuse.js");
  const received = [];
  const mock = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => { body += c; });
    req.on("end", () => { received.push({ url: req.url, headers: req.headers, body }); res.end("{}"); });
  });
  await new Promise((r) => mock.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${mock.address().port}`;
  const envOf = (obj) => (name) => obj[name] || "";
  const tick = () => new Promise((r) => setTimeout(r, 30));
  try {
    // Disabled: no env, and enabled-but-incomplete, send nothing.
    ok(langfuseConfig(envOf({})).enabled === false, "langfuse disabled with no env");
    ok(langfuseConfig(envOf({ LANGFUSE_ENABLED: "true", LANGFUSE_BASE_URL: base })).enabled === false,
      "langfuse disabled without keys");
    const off = createLangfuseTracer({ getEnv: envOf({}) });
    ok(off.record({ provider: "poe", model: "m" }) === false, "disabled tracer queues nothing");
    await tick();
    ok(received.length === 0, "disabled tracer makes no requests");

    // Enabled: metadata-only payload, content fields dropped.
    const on = createLangfuseTracer({ getEnv: envOf({
      LANGFUSE_ENABLED: "true", LANGFUSE_BASE_URL: base,
      LANGFUSE_PUBLIC_KEY: "pk-test", LANGFUSE_SECRET_KEY: "sk-test",
    }) });
    ok(on.record({
      provider: "ollama-cloud", model: "cloud-model", status: "ok", httpStatus: 200,
      latencyMs: 123, toolName: "chat.completions",
      inputTokens: 10, outputTokens: 5, totalTokens: 15,
      sessionId: "raw-session-id-123",
      prompt: "SECRET PROMPT TEXT", content: "SECRET COMPLETION TEXT",
      messages: [{ role: "user", content: "SECRET MESSAGE" }], apiKey: "SECRET-KEY",
    }) === true, "enabled tracer queues a span");
    await on._drain(); await tick();
    ok(received.length === 1 && received[0].url === "/api/public/otel/v1/traces",
      "span POSTed to OTLP traces path");
    ok(received[0].headers.authorization ===
       "Basic " + Buffer.from("pk-test:sk-test").toString("base64") &&
       received[0].headers["x-langfuse-ingestion-version"] === "4",
      "Basic pk:sk auth + ingestion-version 4 header");
    const body = received[0].body;
    ok(body.includes("ollama-cloud") && body.includes("cloud-model") &&
       body.includes("gen_ai.usage.input_tokens") && body.includes("sahbi.session_hash"),
      "payload carries provider/model/tokens/session hash");
    ok(!body.includes("SECRET") && !body.includes("raw-session-id-123"),
      "payload has NO prompt/completion/message/key/raw session id");

    // Failure is silent: dead endpoint, record + drain never throw.
    const dead = createLangfuseTracer({ getEnv: envOf({
      LANGFUSE_ENABLED: "true", LANGFUSE_BASE_URL: "http://127.0.0.1:1",
      LANGFUSE_PUBLIC_KEY: "pk", LANGFUSE_SECRET_KEY: "sk",
    }) });
    ok(dead.record({ provider: "poe", model: "m", status: "error" }) === true,
      "dead endpoint still queues without throwing");
    await dead._drain();
    ok(true, "dead endpoint drain resolves silently");

    // Bounded queue: a hanging endpoint cannot grow memory unbounded.
    const hanging = createLangfuseTracer({
      getEnv: envOf({ LANGFUSE_ENABLED: "true", LANGFUSE_BASE_URL: base,
        LANGFUSE_PUBLIC_KEY: "pk", LANGFUSE_SECRET_KEY: "sk" }),
      fetchImpl: () => new Promise(() => {}),
    });
    let queued = 0;
    for (let i = 0; i < 150; i++) if (hanging.record({ provider: "p", model: "m" })) queued++;
    ok(queued <= 101 && hanging._queueLength() <= 100,
      `queue bounded (queued ${queued}, pending ${hanging._queueLength()})`);
  } finally {
    mock.close();
  }
  console.log(`external-tools: ${passed} assertions passed`);
})().catch((err) => { console.error(err); process.exit(1); });
