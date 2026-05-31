const fs = require('fs');
const path = require('path');
const os = require('os');

const runtimeScript = path.join(process.env.APPDATA || os.homedir(), 'antigravity-auto-model-selector', 'switch-model.js');

if (!fs.existsSync(runtimeScript)) {
  console.error('ERROR: Runtime switcher not found. Run "node install.js --workspace <workspace>" from the antigravity-auto-model-selector repo first.');
  process.exit(1);
}

require(runtimeScript);
