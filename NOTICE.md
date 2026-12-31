# Notice — name and branding

Sahbi AI is open source under the MIT licence (see `LICENSE`). That
licence covers the **code** only. It does not grant any rights in the
**Sahbi AI name, the fennec logo, or the project's branding**.

You are very welcome to fork, modify and self-host this code — that is
what it is for. If you publish or run a modified version, please:

- give your version its own name and logo (renaming your fork is the
  friendly default), and
- do not present it in a way that implies it is the official Sahbi AI
  project or is endorsed by it.

Saying "based on Sahbi AI" with a link back to
<https://github.com/aliyessin-ui/sahbi-ai> is appreciated and fine.

## External tools (not bundled)

Sahbi AI optionally connects to tools you run yourself (see
`docs/EXTERNAL-TOOLS.md`). No code from any of them is copied or
bundled, and each remains under its own licence:

- Magnitude (`magnitudedev/magnitude`, Apache-2.0) and Strata
  (`Niko1221/Strata`, MIT) — local provider presets.
- Hindsight (`hindsightai/hindsight`, MIT), MCP Toolbox
  (`googleapis/mcp-toolbox`, Apache-2.0), Freefall
  (`walidboulanouar/freefall`, MIT) and LangBot
  (`langbot-app/LangBot`, Apache-2.0) — MCP fill presets.
- OpenUI: the `sahbi-ui` visual cards adopt the generative-UI
  **pattern** of `thesysdev/openui` (MIT) only — Sahbi's renderer is
  its own code, with no dependency, telemetry, or cloud service. The
  separate `wandb/openui` app (Apache-2.0) is not used.
- Orca (`StablyAI/orca`, MIT) and OpenHands
  (`All-Hands-AI/OpenHands`, MIT core; Enterprise MCP commercial) —
  mentioned for development only; not integrated.
- Ollama (`ollama/ollama`, MIT) — local provider preset; Ollama Cloud
  is Ollama's hosted service, connected with your own key.
- Dify (`langgenius/dify`, modified Apache-2.0 — no multi-tenant
  hosting, keep the logo with its frontend), ComfyUI
  (`comfyanonymous/ComfyUI`, GPL-3.0 — external server/cloud only, no
  ComfyUI code or templates bundled), n8n (`n8n-io/n8n`, Sustainable
  Use License, not OSI — your own instance only) and RAGFlow
  (`infiniflow/ragflow`, Apache-2.0) — MCP fill presets.
- Langfuse (`langfuse/langfuse`, MIT core + enterprise EE parts) —
  optional operator tracing hook; Sahbi only POSTs metadata to a
  Langfuse the operator configures.
