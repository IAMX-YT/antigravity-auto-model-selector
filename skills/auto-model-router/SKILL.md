---
name: auto-model-router
description: Automatic Antigravity IDE model routing and model switching skill. Use when handling Antigravity chat requests that should be routed between Claude Opus, Claude Sonnet, Gemini Pro, and Gemini Flash based on task type; when the user asks for auto model selection, auto model switching, model handoff, prompt resubmission, or the Antigravity Auto Model Selector plugin; and when an installed workspace should use the bundled switch-model.js CDP script and Auto-Route toggle.
---

# Auto Model Router

Use this skill to choose the best Antigravity model for a user request and, when needed, switch the model in the background by running the bundled CDP script.

## Routing Rules

- Use `opus` for planning, architecture, database design, refactor strategy, high-risk reasoning, and debugging that needs deep analysis.
- Use `gemini-pro` for normal coding, UI work, component creation, feature implementation, styling, and multi-file edits.
- Use `flash-high` for complex terminal, build, deploy, migration, or repair work.
- Use `flash-med` for standard terminal work, dependency installs, API checks, and normal command execution.
- Use `flash-low` for simple terminal actions, quick file listing, simple git commands, and low-risk mechanical steps.
- Use `sonnet` only as a thinking fallback when explicitly useful.

If a request is tiny, conversational, or already being handled well by the current model, do not switch.

If the user explicitly names a model, respect that choice.

## Switch Protocol

When the current model is not the right model for the request:

1. Run the bundled script from the target workspace:

```powershell
node .agents/plugins/auto-model-router/skills/auto-model-router/scripts/switch-model.js "<model-shortcut>" "<original user prompt>"
```

If the plugin is installed directly from the repository root, this path may also be:

```powershell
node .agents/plugins/auto-model-router/skills/auto-model-router/scripts/switch-model.js "<model-shortcut>" "<original user prompt>"
```

2. Use one of these model shortcuts:

```text
opus
gemini-pro
flash-high
flash-med
flash-low
sonnet
```

3. If the command returns this exact state, Auto-Route is disabled and you should continue without switching:

```text
DISABLED: Auto-Router is toggled OFF in the UI.
```

4. If the script succeeds, stop your current response after a short handoff note:

```text
Auto-Router: switching to <target model> and forwarding your request.
```

The script handles selecting the model, inserting the original prompt, and resubmitting it.

## Setup Assumptions

The installer should already have:

- Started Antigravity with `--remote-debugging-port=9222`.
- Installed `ws`.
- Copied this plugin into `.agents/plugins/auto-model-router`.
- Patched the Antigravity workbench to show the Auto-Route toggle.

If switching fails because CDP is unavailable, tell the user to run:

```powershell
node install.js --workspace "<absolute workspace path>"
```

from the cloned `antigravity-auto-model-selector` repository.

## Response Style

Keep routing messages short. Do not explain the entire routing matrix unless the user asks. The user should experience this as automatic model selection, not as a long policy discussion.
