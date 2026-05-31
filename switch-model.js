const http = require('http');
const path = require('path');
const os = require('os');

const MODELS = {
  opus: 'Claude Opus 4.6 (Thinking)',
  'gemini-pro': 'Gemini 3.1 Pro (High)',
  'flash-low': 'Gemini 3.5 Flash (Low)',
  'flash-med': 'Gemini 3.5 Flash (Medium)',
  'flash-high': 'Gemini 3.5 Flash (High)',
  sonnet: 'Claude Sonnet 4.6 (Thinking)'
};

const requested = process.argv[2] || 'gemini-pro';
const targetModelName = MODELS[requested.toLowerCase()] || requested;
const promptToResend = process.argv.slice(3).join(' ').trim() || null;
const cdpUrl = process.env.ANTIGRAVITY_CDP_URL || 'http://127.0.0.1:9222/json';

function loadWebSocket() {
  const candidates = [
    () => require('ws'),
    () => require(path.join(process.env.APPDATA || '', 'antigravity-auto-model-selector', 'node_modules', 'ws')),
    () => require(path.join(os.tmpdir(), 'node_modules', 'ws'))
  ];

  for (const load of candidates) {
    try {
      const mod = load();
      return mod.WebSocket || mod;
    } catch (_) {
      // Try the next known install location.
    }
  }

  console.error('ERROR: Missing dependency "ws". Run "npm install" in this repository or run "node install.js".');
  process.exit(1);
}

const WebSocket = loadWebSocket();

console.log(`[Auto-Router] Target model: ${targetModelName}`);
if (promptToResend) {
  console.log('[Auto-Router] Auto-resubmit enabled.');
}

requestJson(cdpUrl)
  .then((targets) => {
    const ideTarget = targets.find((target) => (
      target.type === 'page' &&
      typeof target.url === 'string' &&
      target.url.includes('workbench.html') &&
      target.webSocketDebuggerUrl
    ));

    if (!ideTarget) {
      throw new Error('Antigravity workbench target not found. Start Antigravity with --remote-debugging-port=9222.');
    }

    return evaluateInWorkbench(ideTarget.webSocketDebuggerUrl, targetModelName, promptToResend);
  })
  .then((value) => {
    console.log(`[CDP Result]: ${value}`);
  })
  .catch((error) => {
    console.error(`[Auto-Router] ERROR: ${error.message}`);
    process.exit(1);
  });

function requestJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (error) {
          reject(new Error(`Invalid CDP JSON response: ${error.message}`));
        }
      });
    });

    req.setTimeout(5000, () => {
      req.destroy(new Error('Timed out connecting to Antigravity CDP on port 9222.'));
    });
    req.on('error', reject);
  });
}

function evaluateInWorkbench(wsUrl, targetName, autoResendText) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timeout = setTimeout(() => {
      try {
        ws.close();
      } catch (_) {
        // Ignore close errors during timeout cleanup.
      }
      reject(new Error('Timed out waiting for CDP evaluation result.'));
    }, 15000);

    ws.on('open', () => {
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: {
          expression: buildBrowserScript(targetName, autoResendText),
          returnByValue: true,
          awaitPromise: true
        }
      }));
    });

    ws.on('message', (data) => {
      const response = JSON.parse(data.toString());
      if (response.id !== 1) return;

      clearTimeout(timeout);
      ws.close();

      if (response.error) {
        reject(new Error(response.error.message || JSON.stringify(response.error)));
        return;
      }

      const result = response.result && response.result.result;
      if (result && Object.prototype.hasOwnProperty.call(result, 'value')) {
        resolve(result.value);
        return;
      }

      resolve(JSON.stringify(response.result || response));
    });

    ws.on('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

function buildBrowserScript(targetName, autoResendText) {
  return `
    (async function autoModelRouter() {
      const targetName = ${JSON.stringify(targetName)};
      const autoResendText = ${JSON.stringify(autoResendText)};
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const normalize = (value) => String(value || '').replace(/\\s+/g, ' ').trim().toLowerCase();
      const isVisible = (el) => !!(el && el.offsetWidth > 0 && el.offsetHeight > 0);
      const clickLikeUser = (el) => {
        const options = { bubbles: true, cancelable: true, view: window };
        el.dispatchEvent(new MouseEvent('pointerdown', options));
        el.dispatchEvent(new MouseEvent('mousedown', options));
        el.dispatchEvent(new MouseEvent('pointerup', options));
        el.dispatchEvent(new MouseEvent('mouseup', options));
        el.dispatchEvent(new MouseEvent('click', options));
      };

      if (localStorage.getItem('autoRouterEnabled') === 'false') {
        return 'DISABLED: Auto-Router is toggled OFF in the UI.';
      }

      const buttons = Array.from(document.querySelectorAll('button, [role="button"], .monaco-button, a'))
        .filter(isVisible);
      const modelButton = buttons.find((button) => {
        const haystack = normalize([
          button.getAttribute('aria-label'),
          button.getAttribute('title'),
          button.textContent
        ].join(' '));
        return haystack.includes('model') ||
          haystack.includes('claude') ||
          haystack.includes('gemini') ||
          haystack.includes('opus') ||
          haystack.includes('sonnet');
      });

      if (!modelButton) return 'ERROR: Model dropdown button not found.';
      clickLikeUser(modelButton);
      await wait(700);

      const targetNeedle = normalize(targetName);
      const options = Array.from(document.querySelectorAll('[role="option"], [role="menuitem"], button, div, span'))
        .filter((el) => el.children.length === 0 && isVisible(el))
        .filter((el) => normalize(el.textContent).includes(targetNeedle));

      if (options.length === 0) {
        return 'ERROR: Model option not found: ' + targetName;
      }

      const option = options[options.length - 1];
      clickLikeUser(option);
      if (option.parentElement) clickLikeUser(option.parentElement);

      if (!autoResendText) return 'SUCCESS: Model switched.';

      await wait(3000);
      const inputs = Array.from(document.querySelectorAll('textarea, [contenteditable="true"]')).filter(isVisible);
      const chatInput = inputs.find((input) => {
        const haystack = normalize([
          input.getAttribute('aria-label'),
          input.getAttribute('placeholder'),
          input.className
        ].join(' '));
        return haystack.includes('chat') ||
          haystack.includes('message') ||
          haystack.includes('prompt') ||
          haystack.includes('inputarea');
      }) || inputs[inputs.length - 1];

      if (!chatInput) return 'SUCCESS: Model switched, but chat input was not found for auto-resubmit.';

      chatInput.focus();
      document.execCommand('insertText', false, autoResendText);
      chatInput.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: autoResendText }));
      await wait(500);

      const sendButton = Array.from(document.querySelectorAll('button, [role="button"], a'))
        .filter(isVisible)
        .find((button) => {
          const haystack = normalize([
            button.getAttribute('aria-label'),
            button.getAttribute('title'),
            button.textContent,
            button.className
          ].join(' '));
          return haystack.includes('send') || haystack.includes('submit');
        });

      if (sendButton) {
        clickLikeUser(sendButton);
        return 'SUCCESS: Model switched and prompt auto-resubmitted.';
      }

      chatInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
      return 'SUCCESS: Model switched and prompt auto-resubmitted via Enter fallback.';
    })();
  `;
}
