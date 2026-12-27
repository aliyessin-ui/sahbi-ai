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
- Orca (`StablyAI/orca`, MIT) — mentioned for development only; not
  integrated.
