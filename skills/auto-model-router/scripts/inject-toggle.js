const http = require('http');
const path = require('path');
const os = require('os');
const WebSocket = require(path.join(os.tmpdir(), 'node_modules', 'ws')).WebSocket || require('ws');

const req = http.get('http://127.0.0.1:9222/json', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        const targets = JSON.parse(data);
        const ideTarget = targets.find(t => t.type === 'page' && t.url.includes('workbench.html'));
        if (ideTarget) connectToCDP(ideTarget.webSocketDebuggerUrl);
    });
});

function connectToCDP(wsUrl) {
    const ws = new WebSocket(wsUrl);
    ws.on('open', () => {
        const browserScript = `
            (function() {
                try {
                    // 1. Force hide the native/old toggle container via CSS so it never re-renders
                    let styleTag = document.getElementById('auto-router-hide-css');
                    if (!styleTag) {
                        styleTag = document.createElement('style');
                        styleTag.id = 'auto-router-hide-css';
                        styleTag.textContent = '#auto-router-toggle-container { display: none !important; width: 0 !important; height: 0 !important; opacity: 0 !important; pointer-events: none !important; overflow: hidden !important; position: absolute !important; }';
                        document.head.appendChild(styleTag);
                    }
                    
                    // Attempt to remove it directly as well just in case
                    const oldToggle = document.getElementById('auto-router-toggle-container');
                    if (oldToggle) {
                        oldToggle.style.display = 'none';
                    }

                    // 2. Remove any previously injected toggles of ours
                    const myToggle = document.getElementById('auto-route-switch');
                    if (myToggle) myToggle.remove();

                    // 3. Inject EXACTLY one toggle next to MCP Error
                    const mcpErrorTexts = Array.from(document.querySelectorAll('*')).filter(el => 
                        el.textContent && el.textContent.includes('MCP Error') && el.children.length === 0
                    );
                    
                    let targetContainer = null;
                    if (mcpErrorTexts.length > 0) {
                        targetContainer = mcpErrorTexts[mcpErrorTexts.length - 1].parentElement;
                    } else {
                        return "MCP Error not found";
                    }

                    const toggleContainer = document.createElement('div');
                    toggleContainer.id = 'auto-route-switch';
                    toggleContainer.style.display = 'flex';
                    toggleContainer.style.alignItems = 'center';
                    toggleContainer.style.gap = '6px';
                    toggleContainer.style.marginRight = '8px';
                    toggleContainer.style.marginLeft = '8px';
                    toggleContainer.style.fontSize = '12px';
                    toggleContainer.style.color = 'var(--vscode-descriptionForeground)';

                    const label = document.createElement('span');
                    label.textContent = 'Auto-Route';

                    const toggleOuter = document.createElement('div');
                    toggleOuter.style.width = '28px';
                    toggleOuter.style.height = '14px';
                    toggleOuter.style.borderRadius = '14px';
                    toggleOuter.style.cursor = 'pointer';
                    toggleOuter.style.position = 'relative';
                    toggleOuter.style.transition = 'background-color 0.2s';
                    
                    const toggleInner = document.createElement('div');
                    toggleInner.style.width = '10px';
                    toggleInner.style.height = '10px';
                    toggleInner.style.borderRadius = '50%';
                    toggleInner.style.backgroundColor = '#ffffff';
                    toggleInner.style.position = 'absolute';
                    toggleInner.style.top = '2px';
                    toggleInner.style.transition = 'left 0.2s';
                    
                    function updateBtnState() {
                        const isEnabled = localStorage.getItem('autoRouterEnabled') !== 'false';
                        if (isEnabled) {
                            toggleOuter.style.backgroundColor = '#007acc';
                            toggleInner.style.left = '16px';
                        } else {
                            toggleOuter.style.backgroundColor = '#4d4d4d';
                            toggleInner.style.left = '2px';
                        }
                    }
                    
                    updateBtnState();

                    toggleOuter.onclick = (e) => {
                        e.stopPropagation();
                        const isEnabled = localStorage.getItem('autoRouterEnabled') !== 'false';
                        localStorage.setItem('autoRouterEnabled', !isEnabled);
                        updateBtnState();
                    };

                    toggleOuter.appendChild(toggleInner);
                    toggleContainer.appendChild(label);
                    toggleContainer.appendChild(toggleOuter);

                    const svgIcon = targetContainer.querySelector('svg');
                    if (svgIcon) {
                        targetContainer.insertBefore(toggleContainer, svgIcon);
                    } else {
                        targetContainer.insertBefore(toggleContainer, mcpErrorTexts[mcpErrorTexts.length - 1]);
                    }
                    
                    return "CSS hidden. Toggle injected.";
                } catch(e) {
                    return "ERROR: " + e.toString();
                }
            })();
        `;
        ws.send(JSON.stringify({
            id: 1,
            method: 'Runtime.evaluate',
            params: { expression: browserScript, returnByValue: true }
        }));
    });
    ws.on('message', m => { 
        const json = JSON.parse(m.toString());
        if (json.result && json.result.result) {
            console.log(json.result.result.value);
        }
        ws.close(); 
    });
}
