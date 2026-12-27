# External tools

Sahbi AI stays zero-dependency. None of the tools below is bundled,
vendored, or required: each one is something **you** run yourself and
connect through a surface Sahbi already has — a local OpenAI-compatible
provider, an MCP preset (Tools → MCP connectors), or a pattern Sahbi
implements on its own. Nothing here sends your data anywhere new; the
only traffic is to the server you configured.

How to read the verdicts:

- **Local provider preset** — set the model env var and Sahbi offers it
  next to Ollama. Enabled only when the model env var is set.
- **MCP preset** — Tools → MCP connectors → pick the preset → **Fill
  preset** fills the name + URL and shows the safety note. You still
  paste your own token and click **Add server**. Every tool call still
  asks for confirmation with the exact arguments, plus your account
  password and MFA. Agents never call MCP tools on their own.
- **Pattern only / dev-only / rejected** — no runtime integration, and
  why.

All MCP presets below are loopback `http://127.0.0.1…` URLs. Sahbi
blocks those unless the operator sets `MCP_ALLOW_LOCAL=true`, which is
for **local development only** — anyone logged in could then make the
server POST to loopback HTTP services. On a public deployment, put the
tool behind your own public https URL instead and edit the filled URL.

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
