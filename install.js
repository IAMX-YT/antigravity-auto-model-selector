const fs = require('fs');
const path = require('path');
const os = require('os');
const childProcess = require('child_process');

const repoRoot = __dirname;
const appDataInstallDir = path.join(process.env.APPDATA || os.homedir(), 'antigravity-auto-model-selector');
const args = parseArgs(process.argv.slice(2));
const workspaceDir = args.workspace ? path.resolve(args.workspace) : null;

main().catch((error) => {
  console.error(`[setup] ERROR: ${error.message}`);
  process.exit(1);
});

async function main() {
  assertWindows();
  console.log('Antigravity Auto Model Selector setup');
  console.log('=======================================');

  const antigravityExe = findAntigravityExe();
  const workbenchHtml = findWorkbenchHtml(antigravityExe);

  console.log(`[setup] Antigravity executable: ${antigravityExe}`);
  console.log(`[setup] Workbench HTML: ${workbenchHtml}`);

  closeAntigravity();
  installNodeDependencies();
  mirrorRuntimeInstall();
  patchWorkbench(workbenchHtml);
  createDebugShortcut(antigravityExe);

  if (workspaceDir) {
    installWorkspacePlugin(workspaceDir);
  } else {
    console.log('[setup] Workspace plugin skipped. Pass --workspace "C:\\path\\to\\project" to install it.');
  }

  startAntigravity(antigravityExe);

  console.log('');
  console.log('DONE: Antigravity was configured and relaunched with CDP enabled.');
  console.log('Ask the user to type "done" in the chat. After that, the auto-model-router skill can activate.');
}

function parseArgs(rawArgs) {
  const parsed = {};
  for (let i = 0; i < rawArgs.length; i += 1) {
    const arg = rawArgs[i];
    if (arg === '--workspace') {
      parsed.workspace = rawArgs[i + 1];
      i += 1;
    } else if (arg.startsWith('--workspace=')) {
      parsed.workspace = arg.slice('--workspace='.length);
    }
  }
  return parsed;
}

function assertWindows() {
  if (process.platform !== 'win32') {
    throw new Error('This installer currently supports Windows because Antigravity shortcut patching is Windows-specific.');
  }
}

function findAntigravityExe() {
  const localPrograms = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Programs');
  const preferred = [
    path.join(localPrograms, 'antigravity', 'Antigravity.exe'),
    path.join(localPrograms, 'Antigravity IDE', 'Antigravity IDE.exe')
  ];

  for (const candidate of preferred) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const matches = [];
  walk(localPrograms, (filePath, stat) => {
    if (!stat.isFile()) return;
    const name = path.basename(filePath).toLowerCase();
    if (name.includes('antigravity') && name.endsWith('.exe') && !name.includes('uninstall')) {
      matches.push(filePath);
    }
  }, 4);

  if (matches.length === 0) {
    throw new Error(`Could not find Antigravity.exe under ${localPrograms}`);
  }

  matches.sort((a, b) => a.length - b.length);
  return matches[0];
}

function findWorkbenchHtml(antigravityExe) {
  const roots = [
    path.dirname(antigravityExe),
    path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Programs')
  ];

  const exactSuffix = path.join('out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html').toLowerCase();
  const matches = [];

  for (const root of roots) {
    walk(root, (filePath, stat) => {
      if (!stat.isFile()) return;
      if (path.basename(filePath).toLowerCase() !== 'workbench.html') return;
      const lower = filePath.toLowerCase();
      if (!lower.includes('antigravity')) return;
      matches.push(filePath);
    }, 8);
  }

  const preferred = matches.find((filePath) => filePath.toLowerCase().endsWith(exactSuffix));
  if (preferred) return preferred;
  if (matches.length > 0) return matches[0];

  throw new Error('Could not find Antigravity workbench.html to patch the UI toggle.');
}

function closeAntigravity() {
  console.log('[setup] Closing Antigravity processes...');
  const commands = [
    'Get-Process | Where-Object { $_.ProcessName -match "Antigravity" } | Stop-Process -Force -ErrorAction SilentlyContinue',
    'Start-Sleep -Milliseconds 800'
  ];
  runPowerShell(commands.join('; '), { stdio: 'ignore' });
}

function installNodeDependencies() {
  if (fs.existsSync(path.join(repoRoot, 'node_modules', 'ws'))) {
    console.log('[setup] Node dependency ws already installed.');
    return;
  }

  console.log('[setup] Installing Node dependency ws...');
  run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: repoRoot });
}

function mirrorRuntimeInstall() {
  console.log(`[setup] Mirroring runtime files to ${appDataInstallDir}`);
  fs.mkdirSync(appDataInstallDir, { recursive: true });
  copyFile(path.join(repoRoot, 'switch-model.js'), path.join(appDataInstallDir, 'switch-model.js'));
  copyFile(path.join(repoRoot, 'auto-router-toggle.js'), path.join(appDataInstallDir, 'auto-router-toggle.js'));

  const sourceNodeModules = path.join(repoRoot, 'node_modules');
  const targetNodeModules = path.join(appDataInstallDir, 'node_modules');
  fs.mkdirSync(targetNodeModules, { recursive: true });
  copyDir(path.join(sourceNodeModules, 'ws'), path.join(targetNodeModules, 'ws'));
}

function patchWorkbench(workbenchHtml) {
  const targetDir = path.dirname(workbenchHtml);
  const targetTogglePath = path.join(targetDir, 'auto-router-toggle.js');
  copyFile(path.join(repoRoot, 'auto-router-toggle.js'), targetTogglePath);

  let html = fs.readFileSync(workbenchHtml, 'utf8');
  if (html.includes('auto-router-toggle.js')) {
    console.log('[setup] workbench.html already contains auto-router-toggle.js.');
    return;
  }

  const moduleTag = '<script src="./workbench.js" type="module"></script>';
  const plainTag = '<script src="./workbench.js"></script>';
  const injectTag = '<script src="./auto-router-toggle.js" type="module"></script>';

  if (html.includes(moduleTag)) {
    html = html.replace(moduleTag, `${moduleTag}\n\t${injectTag}`);
  } else if (html.includes(plainTag)) {
    html = html.replace(plainTag, `${plainTag}\n\t${injectTag}`);
  } else if (html.includes('</body>')) {
    html = html.replace('</body>', `\t${injectTag}\n</body>`);
  } else {
    throw new Error('Could not find a safe injection point in workbench.html.');
  }

  fs.copyFileSync(workbenchHtml, `${workbenchHtml}.auto-model-router.bak`);
  fs.writeFileSync(workbenchHtml, html, 'utf8');
  console.log('[setup] Patched workbench.html with the UI toggle.');
}

function createDebugShortcut(antigravityExe) {
  const desktop = path.join(os.homedir(), 'Desktop');
  const shortcutPath = path.join(desktop, 'Antigravity Auto Router.lnk');
  const ps = `
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut(${toPowerShellString(shortcutPath)})
    $shortcut.TargetPath = ${toPowerShellString(antigravityExe)}
    $shortcut.Arguments = "--remote-debugging-port=9222"
    $shortcut.WorkingDirectory = ${toPowerShellString(path.dirname(antigravityExe))}
    $shortcut.Description = "Antigravity IDE with Auto Model Selector enabled"
    $shortcut.Save()
  `;
  runPowerShell(ps, { stdio: 'ignore' });
  console.log(`[setup] Created/updated shortcut: ${shortcutPath}`);
}

function installWorkspacePlugin(targetWorkspaceDir) {
  if (!fs.existsSync(targetWorkspaceDir)) {
    throw new Error(`Workspace path does not exist: ${targetWorkspaceDir}`);
  }

  const destination = path.join(targetWorkspaceDir, '.agents', 'plugins', 'auto-model-router');
  console.log(`[setup] Installing workspace plugin: ${destination}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  copyDir(path.join(repoRoot, 'plugin'), destination);
}

function startAntigravity(antigravityExe) {
  console.log('[setup] Relaunching Antigravity with remote debugging enabled...');
  childProcess.spawn(antigravityExe, ['--remote-debugging-port=9222'], {
    cwd: path.dirname(antigravityExe),
    detached: true,
    stdio: 'ignore',
    windowsHide: false
  }).unref();
}

function walk(root, visitor, maxDepth, depth = 0) {
  if (!root || !fs.existsSync(root) || depth > maxDepth) return;

  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch (_) {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(root, entry.name);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch (_) {
      continue;
    }

    visitor(fullPath, stat);
    if (entry.isDirectory()) {
      walk(fullPath, visitor, maxDepth, depth + 1);
    }
  }
}

function copyFile(source, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

function copyDir(source, destination) {
  if (!fs.existsSync(source)) {
    throw new Error(`Missing source directory: ${source}`);
  }

  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(destination, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDir(sourcePath, destinationPath);
    } else {
      copyFile(sourcePath, destinationPath);
    }
  }
}

function run(command, commandArgs, options = {}) {
  const result = childProcess.spawnSync(command, commandArgs, {
    stdio: 'inherit',
    shell: false,
    ...options
  });

  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed with exit code ${result.status}`);
  }
}

function runPowerShell(script, options = {}) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  const result = childProcess.spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {
    stdio: 'inherit',
    ...options
  });

  if (result.status !== 0) {
    throw new Error(`PowerShell command failed with exit code ${result.status}`);
  }
}

function toPowerShellString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}
