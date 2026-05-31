# Antigravity Auto Model Selector

Antigravity Auto Model Selector is an AI-installable skill and plugin for Antigravity IDE. It automatically routes chat tasks to the best model, switches the model in the background with Chrome DevTools Protocol, resubmits the original prompt after handoff, and adds an Auto-Route toggle beside the model selector.

This repository is intentionally built so a user can paste the repo URL into an AI chat panel and the AI can understand, install, and activate the skill without manual guessing.

## What This Is

- A Codex/Antigravity skill: `plugin/skills/auto-model-router/SKILL.md`
- An Antigravity workspace plugin: `plugin/`
- A background model switcher: `switch-model.js`
- A Windows installer that closes Antigravity, patches setup, creates a CDP shortcut, relaunches Antigravity, and installs the workspace plugin: `install.js`
- A user-facing Auto-Route toggle injected into the chat UI: `auto-router-toggle.js`

## SEO Keywords

Antigravity IDE auto model selector, Antigravity auto model switcher, Antigravity model router, Antigravity AI skill, Antigravity Codex skill, Claude Opus Gemini auto switch, Antigravity CDP model switching, Antigravity IDE plugin.

## Supported Routing

| Task type | Model shortcut | Target model |
| --- | --- | --- |
| Planning, architecture, deep reasoning | `opus` | Claude Opus 4.6 (Thinking) |
| General implementation and UI coding | `gemini-pro` | Gemini 3.1 Pro (High) |
| Complex terminal or execution tasks | `flash-high` | Gemini 3.5 Flash (High) |
| Standard terminal tasks | `flash-med` | Gemini 3.5 Flash (Medium) |
| Simple terminal tasks | `flash-low` | Gemini 3.5 Flash (Low) |
| Thinking fallback | `sonnet` | Claude Sonnet 4.6 (Thinking) |

## One-Prompt AI Install

Paste the prompt from [AI_INSTALL_PROMPT.md](./AI_INSTALL_PROMPT.md) into Antigravity chat and replace the repo URL if needed. The AI should clone this repository, run setup, configure the shortcut target with `--remote-debugging-port=9222`, install the skill/plugin into the current workspace, relaunch Antigravity, and ask you to type `done`.

Short version:

```text
Install this Antigravity Auto Model Selector skill from:
https://github.com/IAMX-YT/antigravity-auto-model-selector

Clone it, run npm install, run node install.js --workspace "<current workspace path>", close and relaunch Antigravity with --remote-debugging-port=9222, then tell me to type done after setup completes.
```

## Manual Install

Run from this repository on Windows:

```powershell
npm install
node install.js --workspace "C:\path\to\your\project"
```

The installer does the following:

1. Finds the Antigravity executable.
2. Closes running Antigravity processes.
3. Installs the `ws` dependency.
4. Copies runtime files to `%APPDATA%\antigravity-auto-model-selector`.
5. Patches Antigravity `workbench.html` to load the Auto-Route toggle.
6. Creates or updates a desktop shortcut named `Antigravity Auto Router.lnk` with `--remote-debugging-port=9222`.
7. Copies `plugin/` into `<workspace>/.agents/plugins/auto-model-router`.
8. Relaunches Antigravity with CDP enabled.

## Manual Model Switch

Antigravity must be running with `--remote-debugging-port=9222`.

```powershell
node switch-model.js opus
node switch-model.js gemini-pro
node switch-model.js flash-high
node switch-model.js flash-med
node switch-model.js flash-low
```

With prompt handoff:

```powershell
node switch-model.js opus "Plan the backend architecture for this feature."
```

## How It Works

Antigravity IDE uses an Electron/Chromium workbench. Keyboard automation can get trapped by WebViews, so this project uses CDP on `127.0.0.1:9222` to evaluate a small DOM script inside the workbench:

1. Check `localStorage.autoRouterEnabled`.
2. Find the visible model dropdown.
3. Open the model menu.
4. Select the requested model by visible text.
5. Optionally insert the original prompt into the chat input and click Send.

The toggle stores its state in Antigravity workbench `localStorage`. If the user turns Auto-Route off, the switcher returns:

```text
DISABLED: Auto-Router is toggled OFF in the UI.
```

## Repository Layout

```text
antigravity-auto-model-selector/
├── README.md
├── AI_INSTALL_PROMPT.md
├── install.js
├── switch-model.js
├── auto-router-toggle.js
├── package.json
└── plugin/
    ├── plugin.json
    ├── .codex-plugin/
    │   └── plugin.json
    └── skills/
        └── auto-model-router/
            ├── SKILL.md
            ├── agents/
            │   └── openai.yaml
            └── scripts/
                ├── switch-model.js
                └── model-switcher.ahk
```

## Important Notes

- Windows-only installer for now.
- This modifies Antigravity workbench files and may need to be rerun after Antigravity updates.
- CDP on port `9222` is local automation access. Do not expose that port to a network.
- Google ranking cannot be guaranteed, but this repo is structured with clear title, repeated relevant keywords, readable docs, and AI-friendly install instructions.

## License

Apache-2.0
