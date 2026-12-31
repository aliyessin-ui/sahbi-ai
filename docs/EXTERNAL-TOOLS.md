# External tools

Sahbi AI stays zero-dependency. None of the tools below is bundled,
vendored, or required: each one is something **you** run yourself and
connect through a surface Sahbi already has — a local or cloud
OpenAI-compatible provider, an MCP preset (Tools → MCP connectors), an
operator-only tracing hook, or a pattern Sahbi implements on its own.
Fifteen tools are covered below. Nothing here sends your data anywhere new; the
only traffic is to the server you configured.

How to read the verdicts:

- **Local provider preset** — set the model env var and Sahbi offers it
  next to Ollama. Enabled only when the model env var is set.
- **MCP preset** — Tools → MCP connectors → pick the preset → **Fill
  preset** fills the name + URL and shows the safety note. You still
  paste your own token and click **Add server**. Every tool call still
  asks for confirmation with the exact arguments, plus your account
  password and MFA. Agents never call MCP tools on their own.
- **Cloud provider preset** — like the local presets, but hosted by the
  vendor and enabled by an API key (operator env or visitor BYOK).
- **Operator tracing hook** — off by default, enabled only by operator
  env vars, metadata only (never prompt/completion content).
- **Pattern only / dev-only / rejected** — no runtime integration, and
  why.

Five MCP presets below are loopback `http://127.0.0.1…` URLs
(Hindsight, MCP Toolbox, Freefall, LangBot, RAGFlow). Sahbi blocks
those unless the operator sets `MCP_ALLOW_LOCAL=true`, which is for
**local development only** — anyone logged in could then make the
server POST to loopback HTTP services. On a public deployment, put the
tool behind your own public https URL instead and edit the filled URL.
The Dify, ComfyUI Cloud and n8n presets are https URLs you paste or
replace with your own.

## 1. Magnitude — local provider preset

- Repo: `magnitudedev/magnitude` · Licence: Apache-2.0
- What: local inference server with an OpenAI-compatible API.
- Verdict: **adopted as a local provider preset** (same opt-in pattern
  as Ollama). The older Magnitude browser-agent is stale and was
  **rejected** — it is not integrated in any form.

Setup:

1. Run Magnitude on your own PC; it serves
   `http://127.0.0.1:10100/inference/v1`.
2. Set `MAGNITUDE_MODEL=<model id Magnitude serves>` in the Sahbi
   server environment and restart Sahbi. The provider appears as
   "Magnitude (local)" and is configured only while the model env var
   is set.
3. Optional: `MAGNITUDE_BASE_URL` if you moved it, and
   `MAGNITUDE_API_KEY` if your Magnitude requires a key.

Safety: the API key is optional on loopback, but **required if you
expose Magnitude on a network** — never expose it without one. Sahbi
must run on (or reach) the same machine; a phone alone cannot host it.

## 2. Strata — local provider preset

- Repo: `Niko1221/Strata` · Licence: MIT
- What: local mixture-of-experts (MoE) inference with an
  OpenAI-compatible API.
- Verdict: **adopted as a local provider preset** (Ollama pattern).

Setup:

1. Run Strata on your own PC; it serves `http://127.0.0.1:8080/v1`.
2. Set `STRATA_MODEL=<model id Strata serves>` and restart Sahbi. The
   provider appears as "Strata (local)", configured only while the
   model env var is set.
3. Optional: `STRATA_BASE_URL`, `STRATA_API_KEY`.

Safety / honest hardware note: Strata needs a **gaming GPU, at least
32 GB RAM plus VRAM, and roughly 70 GB per model**. It is not a phone
or small-server option. Keep it on loopback, or protect it with a key
before any network exposure.

## 3. Hindsight — MCP preset (agent memory)

- Repo: `hindsightai/hindsight` · Licence: MIT
- What: agent memory server; MCP endpoint per memory bank at
  `http://127.0.0.1:8888/mcp/{bank_id}/`.
- Verdict: **MCP preset + this doc**. Sahbi's own memory is unchanged;
  Hindsight is an extra memory you run and query yourself.

Setup:

1. Self-host Hindsight and create a bank.
2. **Enable authentication first** — self-hosted Hindsight has **no
   auth by default** — and turn on **Memory Defense** (opt-in there).
3. In Sahbi: Tools → MCP connectors → preset "Hindsight (memory)" →
   **Fill preset**, replace `{bank_id}` in the URL with your bank id,
   paste your token, **Add server**, then **Connect**.

Safety: prefer the recall/retain tools. Hindsight also exposes
destructive tools — read the exact arguments on Sahbi's confirmation
before approving any call. Retain costs extra LLM calls on your
Hindsight setup. Loopback needs `MCP_ALLOW_LOCAL=true` (local dev
only) or your own https URL.

## 4. MCP Toolbox — MCP preset (databases)

- Repo: `googleapis/mcp-toolbox` · Licence: Apache-2.0
- What: Go MCP server that exposes database tools you define, at
  `http://127.0.0.1:5000/mcp`.
- Verdict: **MCP preset + this doc**.

Setup:

1. Install MCP Toolbox and write a `tools.yaml` defining **custom,
   parameterized, read-only** tools. Put database secrets in
   `tools.yaml` via `${ENV}` references — never paste them into Sahbi.
2. Connect Toolbox to the database with a **SELECT-only role**.
3. In Sahbi: preset "MCP Toolbox (databases)" → **Fill preset** →
   **Add server** → **Connect**.

Safety: **never use `--prebuilt execute_sql`** — it lets a caller run
arbitrary SQL. Custom parameterized read-only tools plus a
SELECT-only database role is the only supported way here. Loopback
needs `MCP_ALLOW_LOCAL=true` (local dev only) or your own https URL.

## 5. Freefall — MCP preset (computer use, highest privilege)

- Repo: `walidboulanouar/freefall` · Licence: MIT
- What: voice/screen computer-use agent with a real Streamable-HTTP
  MCP server at `http://127.0.0.1:8766/mcp`, Bearer token
  (`FREEFALL_MCP_TOKEN`). macOS Apple silicon mainly.
- Verdict: **MCP preset + safety note**. This is the highest-privilege
  integration in this list: it can see the screen and send input.

Setup:

1. Run Freefall on your Mac and set its `FREEFALL_MCP_TOKEN`.
2. In Sahbi: preset "Freefall (computer use)" → **Fill preset** →
   paste the token → **Add server** → **Connect**.

Safety: **never expose Freefall publicly** — keep it on loopback
(`MCP_ALLOW_LOCAL=true`, local dev only) on a machine you control.
Start with observe/decide-style tools; treat act/run_task-style calls
as handing over your keyboard and mouse. Sahbi already requires
confirmation + account password + MFA for every MCP call — read the
exact arguments before approving.

## 6. LangBot — MCP preset (IM bots)

- Repo: `langbot-app/LangBot` · Licence: Apache-2.0
- What: IM bot platform (Discord, Slack, Matrix, WhatsApp Business,
  and similar channels you configure there) with an MCP server at
  `/mcp` on port 5300, protected by an API key.
- Verdict: **MCP preset + this doc**. Sahbi does not run your bots;
  LangBot does, on your machine, with your channel credentials.

Setup:

1. Self-host LangBot and connect your channels there.
2. **Disable telemetry** — it is **on by default** in LangBot.
3. Create a **scoped API key** for Sahbi; do not use the global key.
4. In Sahbi: preset "LangBot (IM bots)" → **Fill preset**
   (`http://127.0.0.1:5300/mcp`) → paste the scoped key as the token →
   **Add server** → **Connect**.

Safety: a scoped key limits the damage if it leaks; rotate it in
LangBot if you ever paste it anywhere else. Loopback needs
`MCP_ALLOW_LOCAL=true` (local dev only) or your own https URL.

## 7. OpenUI — pattern adopted, runtimes rejected

Two different projects share this name:

- `wandb/openui` (Apache-2.0): prompt-to-HTML app. **Rejected** as a
  runtime and as a dev tool here: it relies on shared server keys and
  has an XSS advisory — the opposite of Sahbi's per-user, text-only
  rendering rules.
- `thesysdev/openui` (MIT): generative-UI pattern. **Pattern only**:
  Sahbi implements its own tiny allowlist renderer
  (`public/openui.js`), with no dependency, no telemetry, and no
  Thesys cloud.

How it works in Sahbi: when you ask Chat or Coding for a card,
dashboard, or visual summary, the agent may include **one** fenced
block labelled `sahbi-ui` containing JSON such as:

```text
{"components":[
  {"type":"heading","text":"Weekly summary"},
  {"type":"stat","label":"Tasks done","value":"12"},
  {"type":"list","items":["Shipped the fix","Wrote the docs"]},
  {"type":"link","label":"Project","url":"https://example.com"}
]}
```

Allowed components only: `heading{text}`, `text{text}`,
`stat{label,value}`, `list{items}`, `link{label,url}` (https only),
`card{title,children}` (flat, no nested cards). Caps: 30 components,
20 list items, bounded text lengths. Unknown types, extra fields, or
non-https links reject the whole block and it is shown as a plain code
block instead. Rendering uses `textContent` only — model output is
never inserted as HTML, so a malicious or confused model cannot inject
markup or script through a card.

## 8. Orca — dev-only, no runtime integration

- Repo: `StablyAI/orca` · Licence: MIT
- What: agent IDE that runs CLI coding agents in git worktrees.
- Verdict: **dev-only / docs only. Runtime rejected**: Orca has no MCP
  server to connect to, its defaults are full-access, and Orca Cloud
  webhooks would add a third-party path Sahbi does not need.

If you develop Sahbi with Orca, that is your local choice — nothing in
Sahbi depends on it. The existing generic webhook connector (operator
`WEBHOOK_URL`, asks before sending) already covers "POST a saved
result as JSON" without any Orca-specific code; do not point it at a
service you do not control, and keep `WEBHOOK_SECRET` set when the
receiver supports it.

## 9. OpenHands — dev-only, no runtime integration

- Repo: `All-Hands-AI/OpenHands` · Licence: MIT core; the Enterprise
  MCP offering is commercial.
- What: coding agents that execute code in a workspace.
- Verdict: **dev-only / docs only. No MCP preset**: there is no
  open-source MCP server to connect to, and a local OpenHands session
  key is effectively full code execution on that machine — far more
  privilege than a Sahbi tool call should hand out.

If you develop Sahbi with OpenHands, that is your local choice —
nothing in Sahbi depends on it. Run it in its Docker sandbox, keep
confirmation mode on, opt out of telemetry
(`AGENT_CANVAS_DISABLE_TELEMETRY=1`), and never expose its port 8000
beyond your own machine.

## 10. Dify — MCP preset (app workflows)

- Repo: `langgenius/dify` · Licence: modified Apache-2.0 — notably no
  multi-tenant hosting as a service, and keep the Dify logo if you use
  its frontend. Sahbi bundles no Dify code and does not host Dify.
- What: build LLM apps/workflows in Dify; each app can expose its own
  MCP Server URL.
- Verdict: **MCP preset + this doc**.

Setup:

1. In your Dify app, enable its MCP server and copy the full per-app
   MCP Server URL.
2. In Sahbi: preset "Dify (app workflow)" → **Fill preset**, replace
   the whole placeholder URL with the URL you copied, then **Add
   server** → **Connect**. Never construct the path yourself.

Safety: the per-app URL itself is a credential — treat it like a
password and regenerate it in Dify if it leaks. Calling it runs your
app workflow, including its code, HTTP and tool steps, with the
credentials stored in Dify, and spends your Dify/model quota; Sahbi
asks for confirmation + password + MFA on every call — confirm each
run. For manual/future use, Dify's REST API is per-app-key based
(`GET /v1/info`, `POST /v1/chat-messages`, `POST /v1/workflows/run`);
Sahbi has no Dify REST connector today.

## 11. Ollama and Ollama Cloud — local + cloud provider presets

- Repo: `ollama/ollama` · Licence: MIT
- What: run open models locally (Ollama), or call Ollama's hosted
  cloud models (Ollama Cloud). Both speak the OpenAI-compatible API.
- Verdict: **both adopted as provider presets**, kept separate so
  local stays no-key/no-account and cloud is clearly key-based.

Local Ollama (already in Sahbi): run Ollama on your own machine and
set `OLLAMA_MODEL` (for example `llama3.1`); it serves
`http://127.0.0.1:11434/v1`, needs no key and no account. Optional
`OLLAMA_BASE_URL` if you moved it. **Never expose port 11434** beyond
your own machine — local Ollama has no auth.

Ollama Cloud: set `OLLAMA_CLOUD_API_KEY` (Bearer key from your Ollama
account) and `OLLAMA_CLOUD_MODEL` to a cloud model name; the base URL
defaults to `https://ollama.com/v1` (`OLLAMA_CLOUD_BASE_URL` to
override). Visitors can also use their own key via BYOK, like other
cloud providers. It is not connected until a key is set, and runs
spend your Ollama Cloud quota. Honest note: cloud signup / phone
verification may block some users (not verified for every country) —
local Ollama needs no account at all.

## 12. ComfyUI — MCP preset (Comfy Cloud) + local API notes

- Repo: `comfyanonymous/ComfyUI` · Licence: GPL-3.0. Sahbi bundles
  no ComfyUI code or templates; it only connects to a server you run
  or subscribe to, which keeps the licences separate.
- What: node-graph image/video generation, locally or via Comfy
  Cloud.
- Verdict: **MCP preset for the official Comfy Cloud MCP + this doc**.
  No Sahbi image provider is built on ComfyUI today; that is a future
  candidate, not a current feature.

Setup (cloud): preset "ComfyUI Cloud (images)" → **Fill preset**
(`https://cloud.comfy.org/mcp`) → paste your Comfy API key as the
token (or use OAuth there) → **Add server** → **Connect**. It needs
your own Comfy account/subscription, and generations spend your
credits — confirm each call.

Local ComfyUI (manual/future): its API is `POST /prompt` with an
API-format workflow JSON, then `/history` and `/view` for results, at
`127.0.0.1:8188` with **no auth** — never expose that port. Custom
nodes are arbitrary Python code, and an untrusted workflow JSON can
reference nodes/models you did not intend: only run workflows and
nodes you trust. A GPU is effectively required.

## 13. n8n — MCP preset (your own instance)

- Repo: `n8n-io/n8n` · Licence: Sustainable Use License — **not**
  OSI open source. Run your own instance under its terms; Sahbi does
  not include or host n8n.
- What: workflow automation; an MCP Server Trigger node exposes
  workflows as MCP tools.
- Verdict: **MCP preset + this doc**.

Setup:

1. On your own n8n instance, add an MCP Server Trigger node and copy
   its Production URL.
2. **Set auth in that node** — n8n MCP auth is **None by default**;
   choose Bearer/Header auth.
3. In Sahbi: preset "n8n (workflows)" → **Fill preset**, replace the
   base and `{path}` with your Production URL, paste the token,
   **Add server** → **Connect**.
4. Turn n8n telemetry off: `N8N_DIAGNOSTICS_ENABLED=false`.

Safety: a workflow can do anything its stored credentials allow
(send mail, write to services, delete data) — read the exact
arguments on Sahbi's confirmation before approving, especially
sends. The same applies to plain webhooks: Sahbi's existing generic
webhook connector (operator `WEBHOOK_URL`, asks before sending) can
POST to an n8n webhook at `{base}/webhook/{path}`. Instance-level
n8n MCP (admin-enabled, covering many workflows at once) is much
broader than one trigger node — only enable it if you understand
exactly which workflows it exposes.

## 14. Langfuse — operator tracing hook (off by default)

- Repo: `langfuse/langfuse` · Licence: MIT core, with enterprise
  (EE) parts under a commercial licence. Sahbi bundles no Langfuse
  code; it only POSTs trace metadata to a Langfuse you choose.
- What: LLM observability — traces, token counts, latency.
- Verdict: **implemented, env-gated and OFF by default**
  (`lib/langfuse.js`, zero dependencies).

Enable (operator only): set all of `LANGFUSE_ENABLED=true`,
`LANGFUSE_BASE_URL`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` and
restart. Sahbi then sends one metadata-only span per LLM call to
`{LANGFUSE_BASE_URL}/api/public/otel/v1/traces` (OTLP/HTTP JSON,
Basic public:secret keys). Sent: provider, model, status, latency,
token counts when the provider reports them, operation name, and an
opaque session hash if one is supplied. **Never sent: prompt or
completion content.** Visitor BYOK calls are not traced at all, and
visitor keys are never read by the tracer. Sending is
fire-and-forget with a bounded queue and short timeout: a slow or
down Langfuse can never block or break a chat, and dropped traces
are not retried.

Safety / honest notes: traces are still operational data — model,
timing and volume patterns can be sensitive, and if you ever extend
tracing elsewhere, prompt/completion traces are a PII risk; keep
this metadata-only. Self-hosting Langfuse is heavy (about 16 GiB
RAM class) — the cloud regions or a small separate server are the
realistic options, and either way your metadata leaves the Sahbi
server for that destination. Turn Langfuse's own telemetry off in
your deployment if you self-host.

## 15. RAGFlow — MCP preset (document Q&A)

- Repo: `infiniflow/ragflow` · Licence: Apache-2.0
- What: document ingestion + retrieval server with an MCP endpoint
  for querying your knowledge bases.
- Verdict: **MCP preset + this doc**. Sahbi's built-in BM25 document
  search stays the default; RAGFlow is an extra server you run.

Setup:

1. Self-host RAGFlow (Docker; about 4 CPU / 16 GB RAM / 50 GB disk —
   not phone-hostable).
2. In RAGFlow, set the default chat and embedding models first, then
   upload documents and let parsing finish.
3. Create a RAGFlow API key.
4. In Sahbi: preset "RAGFlow (documents)" → **Fill preset**
   (`http://127.0.0.1:9380/api/v1/mcp`) → paste the API key as the
   token → **Add server** → **Connect**. Loopback needs
   `MCP_ALLOW_LOCAL=true` (local dev only), or use your remote
   `https://…/api/v1/mcp` URL.

Safety: the API key acts as your RAGFlow account — guard and rotate
it like a password. Its MCP tools are read-only, but they return
document chunks, and your documents and queries go to that server
plus whatever embedding/chat providers you configured in RAGFlow.
Never expose the admin port 9381 or a self-host-mode MCP endpoint
beyond your own machine/network.


## Summary

| Tool | Licence | Verdict |
| --- | --- | --- |
| Magnitude | Apache-2.0 | Local provider preset (`MAGNITUDE_MODEL`) |
| Strata | MIT | Local provider preset (`STRATA_MODEL`) |
| Hindsight | MIT | MCP preset (enable auth + Memory Defense) |
| MCP Toolbox | Apache-2.0 | MCP preset (read-only tools, no `execute_sql`) |
| Freefall | MIT | MCP preset (highest privilege, loopback only) |
| LangBot | Apache-2.0 | MCP preset (telemetry off, scoped key) |
| OpenUI | Apache-2.0 / MIT | wandb rejected; thesysdev pattern only (`sahbi-ui`) |
| Orca | MIT | Dev-only/docs; runtime rejected |
| OpenHands | MIT core (Enterprise MCP commercial) | Dev-only/docs; no preset (session key = code exec) |
| Dify | Modified Apache-2.0 | MCP preset (per-app URL is a credential) |
| Ollama | MIT | Local provider preset (`OLLAMA_MODEL`, no key/account) |
| Ollama Cloud | MIT (hosted service) | Cloud provider preset (`OLLAMA_CLOUD_API_KEY`, Bearer key) |
| ComfyUI | GPL-3.0 (external server only) | MCP preset for Comfy Cloud; local API docs-only |
| n8n | Sustainable Use License (not OSI) | MCP preset (own instance, set auth — None by default) |
| Langfuse | MIT core + EE | Operator tracing hook, off by default, metadata only |
| RAGFlow | Apache-2.0 | MCP preset (own server; built-in BM25 stays default) |
