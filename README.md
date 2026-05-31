# Antigravity Auto Model Selector

This is a plugin for the Antigravity IDE that automatically routes tasks to the appropriate AI model based on task complexity. 

## Features
- **Auto Model Switching**: Evaluates the user's prompt and automatically switches to the best model using Chrome DevTools Protocol (CDP) to interact with the IDE UI.
- **Model Tiers**: Routes requests dynamically to `Claude Opus 4.6`, `Gemini 3.1 Pro`, or `Gemini 3.5 Flash` (Low/Medium/High) depending on task requirements.
- **Auto-Resume**: Upon switching models, it will automatically send a message to the new model to resume processing seamlessly.
- **UI Toggle**: Injects a handy toggle button in the IDE next to the MCP error to easily turn Auto-Routing on and off.

## Installation
To install this plugin:
1. Ensure your Antigravity IDE is launched with remote debugging enabled. To do this, modify the IDE shortcut target to include `--remote-debugging-port=9222`.
2. Copy this entire folder into your workspace plugins directory (`.agents/plugins/`) or your global plugins directory (`~/.gemini/config/plugins/`).
3. Reload the Antigravity IDE window.

## Usage
- The skill will trigger on every user message, evaluate it, and route it to the optimal model.
- If it determines a switch is needed, it will automatically change the dropdown selection, submit a continuation prompt, and seamlessly resume execution.
- To disable auto-routing, simply click the "Auto Model: ON/OFF" toggle injected in your IDE toolbar.

## Structure
- `plugin.json`: Antigravity plugin definition.
- `skills/auto-model-router/SKILL.md`: The agent instruction set for parsing the user request and deciding which model to invoke.
- `skills/auto-model-router/scripts/switch-model.js`: The CDP script that interacts with the DOM to switch the model dropdown and resubmit the prompt.
- `skills/auto-model-router/scripts/inject-toggle.js`: A CDP script that injects the visual toggle button into the IDE toolbar.
