# Sahbi AI Roadmap

Sahbi AI is still being developed. This roadmap shows the direction, not
promised dates. Feedback, ideas and suggestions are welcome — open an
[Issue](https://github.com/aliyessin-ui/sahbi-ai/issues) and tell us what
would help you most.

> مازال نطوّرو في Sahbi AI. هذي الخطة تبين الاتجاه برك، ماشي وعود بتواريخ.
> نرحبو بأي آراء ولا اقتراحات للتطوير في GitHub Issues.

## Done

- **v0.1.0** — Phone-first dashboard with Research, AI Chat, Automation and
  Coding agents, local history, Arabic subtitles and RTL support.
- **v0.2.0** — Connectors: multi-provider AI (Poe, OpenAI, OpenRouter, Groq,
  DeepSeek, Ollama, custom), Tavily/Brave web search with citations,
  reader, optional image generation, and a connectors dashboard.
- **v0.3.0** — Synced with the hosted interface: flat fennec/zellige design,
  Settings drawer, 77 languages with automatic same-language replies,
  accounts with persistent storage. Everyone gets every feature; no
  paid-tier code in this edition.
- **Since 0.3.0 (shipped across 0.4.0–0.6.0, see CHANGELOG)** — phone tools,
  agent memory, sandboxed code runner, Design System, automation
  workflows and scheduled tasks (in-app inbox), Voice Studio, 27
  Engineering Skills workflows, stronger files (DOCX/XLSX/PDF extraction,
  OCR on your own key, exports), fuller Coding (multi-file projects, ZIP,
  GitHub writes with your token + confirmation), installable PWA with
  offline shell, Gmail + Google Calendar OAuth (env-gated, per-user),
  CAPTCHA (env-gated Turnstile), email verification/password reset via
  Resend (env-gated), opt-in TOTP MFA, SQLite store adapter (JSON stays
  default), DNS-pinned fetch / SSRF hardening, and RAG — chat with your
  documents (on-device BM25 keyword search, Arabic normalization,
  documents never leave the phone except the excerpts you send).
- **v0.4.0** — MCP connectors (Streamable HTTP, per-user BYOK): paginated
  `tools/list`, JSON + SSE-framed responses, and tool calls that require
  the account password plus MFA and a one-use approval bound to the exact
  call. SSRF pinned-fetch fixes; CI on Node 22.
- **v0.5.0** — Passkeys/WebAuthn, session hardening, store encryption at
  rest + key rotation, MFA recovery hardening, scrypt OWASP parameters,
  rebrand to Sahbi AI, EN/AR/Darija UI, audit fixes (full syntax check,
  WebAuthn fuzz tests, server.js module split, shared SQLite rate limits).
- **Fixes included in 0.5.0** — OCR spends the user's key, email
  link poisoning fix, MFA change/replay hardening, scheduler run locks
  and missed-run reporting, email failure visibility, service-worker
  shell/update fixes, RAG Arabic/storage/multi-tab fixes, dead-code
  cleanup. MCP SSE/pagination/confirmation binding re-verified with
  tests (issue #25).
- **v0.6.0** — External tools, honestly scoped (see
  `docs/EXTERNAL-TOOLS.md`): MCP fill presets for self-hosted
  Hindsight, MCP Toolbox, Freefall and LangBot (you run the server,
  paste your own token, confirm every call); local Magnitude and
  Strata provider presets (need your own PC/GPU); Sahbi's own
  allowlist `sahbi-ui` visual-card renderer instead of the wandb
  OpenUI app (rejected: shared server keys, XSS advisory); Orca is
  documented as a dev-only tool. Legal/producer protections: operator
  settings substituted into legal pages, expanded Terms/Privacy
  (minimum age, AI-output ownership, indemnity, DMCA, retention,
  sub-processors, breach notice, private privacy channel), and
  `NOTICE.md` reserving the Sahbi AI name/logo from the MIT code
  licence. Zero new dependencies; nothing external is bundled.

- **v0.7.0** — Algerian ivory interface identity (design layer only),
  external tools second set (Ollama Cloud, Dify, ComfyUI, n8n,
  RAGFlow presets, Langfuse tracing hook off by default, OpenHands
  dev-only/docs), and five practical phone-first solutions: ready
  Darija task templates, API key paste guard, "Simplify in Darija"
  button, weak-network draft autosave + offline queue, and an
  encrypted portable backup (PBKDF2-SHA256 + AES-256-GCM, API keys
  excluded). Zero new dependencies.

## Path to 1.0.0 (no promised dates)

1.0.0 is a stability promise, not a feature count: a clean install
works, updates do not lose data, and the core flows are proven on a
real phone.

> 1.0.0 ماشي عدد ميزات، هي وعد بالاستقرار: التثبيت من الصفر يخدم،
> التحديثات ما تضيّعش البيانات، والخدمات الأساسية مجرّبة في تلفون
> حقيقي. بلا وعود بتواريخ.

- **0.7.0** — Real-phone end-to-end tests (browser-driven pass over
  the phone UI; today coverage is unit/integration plus smoke, and
  visual phone confirmation is manual), passkey enrollment confirmed
  on a real device, and fixes from user feedback.
- **0.8.0** — One big feature, chosen by feedback: embeddings for RAG
  (semantic search; needs a model/key story that keeps documents
  on-device and free), Web Push notifications (needs VAPID keys and
  subscription storage; today notifications are local/opt-in only),
  or streaming responses. Not all three at once.
- **0.9.0** — Config/data freeze, tested backup/restore and
  migrations, one-command install, final security review.
- **1.0.0** — Criteria: clean install from zero works, updates do
  not lose data, no known critical defects, complete docs.

## Next candidates (honest status, no dates)

Beyond the path above, in no fixed order. None is promised:

- **Store scaling** — Postgres/multi-instance persistence. Deferred: the
  JSON/SQLite adapters fit a single self-hosted instance, and scaling
  the store is not the bottleneck yet.
- More AI/search providers behind the same connector pattern,
  accessibility and keyboard-navigation improvements, deployment
  guides for specific hosts.

## How to influence this roadmap

- [First impressions / أول انطباع](https://github.com/aliyessin-ui/sahbi-ai/issues/1)
  — install friction and first look.
- [Which feature should come next? / واش الميزة الجاية؟](https://github.com/aliyessin-ui/sahbi-ai/issues/2)
  — vote or suggest.
- [Phone UX problems / مشاكل تجربة التلفون](https://github.com/aliyessin-ui/sahbi-ai/issues/3)
  — layout, speed, Arabic/RTL issues on your phone.
- Open a **feature request**, **connector request** or **bug report** for
  anything else.
- Star the repository if the project helps you — it tells us to keep going.

Please never post API keys, tokens or personal data in an issue.
