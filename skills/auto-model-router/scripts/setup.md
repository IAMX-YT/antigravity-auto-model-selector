# Auto Model Router Setup

Prefer the repository installer:

```powershell
npm install
node install.js --workspace "C:\absolute\path\to\workspace"
```

The installer closes Antigravity, installs dependencies, creates a shortcut with `--remote-debugging-port=9222`, patches the Auto-Route toggle, installs the plugin into the workspace, and relaunches Antigravity.

Manual requirements:

1. Start Antigravity with `--remote-debugging-port=9222`.
2. Ensure the `ws` package is installed.
3. Install this plugin under `.agents/plugins/auto-model-router`.
4. Test switching:

```powershell
node .agents/plugins/auto-model-router/skills/auto-model-router/scripts/switch-model.js "opus"
node .agents/plugins/auto-model-router/skills/auto-model-router/scripts/switch-model.js "gemini-pro"
```

CDP gives local automation access to the IDE process. Keep port `9222` local only.
