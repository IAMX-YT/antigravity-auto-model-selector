# AI Install Prompt

Copy this prompt into Antigravity chat. Replace the repo URL only if you forked the repository.

```text
Install and activate this Antigravity Auto Model Selector skill/plugin:

https://github.com/IAMX-YT/antigravity-auto-model-selector

Important:
- Treat the repository as an AI skill/plugin, not as a normal app.
- Use the current project folder as the target workspace.
- Clone the repository to a safe local tools folder.
- Run npm install in the cloned repository.
- Run: node install.js --workspace "<absolute path of my current project>"
- The installer should close Antigravity, configure the shortcut target with --remote-debugging-port=9222, install the plugin into .agents/plugins/auto-model-router, patch the Auto-Route toggle, and relaunch Antigravity.
- After setup completes, tell me exactly: "Setup complete. Type done to activate the skill."
- When I type done, use the auto-model-router skill for future requests. If Auto-Route is toggled off in the UI, continue normally without switching models.

Do the setup now. Do not only explain it.
```

## Expected AI Actions

The AI should run commands like these, adapted to the user's machine:

```powershell
mkdir "$env:USERPROFILE\antigravity-tools" -Force
cd "$env:USERPROFILE\antigravity-tools"
git clone https://github.com/IAMX-YT/antigravity-auto-model-selector.git
cd antigravity-auto-model-selector
npm install
node install.js --workspace "C:\absolute\path\to\current\project"
```

After the installer finishes, the AI should tell the user:

```text
Setup complete. Type done to activate the skill.
```
