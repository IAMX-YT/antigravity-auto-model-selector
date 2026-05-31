(function() {
    function injectToggle() {
        const modelBtn = Array.from(document.querySelectorAll('button, [role="button"]')).find(b => {
            const label = (b.getAttribute('aria-label') || '').toLowerCase();
            return label.includes('select model');
        });
        if (!modelBtn) return;
        
        const container = modelBtn.closest('.flex.items-center.gap-1');
        if (!container) return;
        
        if (container.querySelector('#auto-router-toggle-container')) return;
        
        const toggleContainer = document.createElement('div');
        toggleContainer.id = 'auto-router-toggle-container';
        toggleContainer.className = 'flex items-center';
        toggleContainer.style.marginLeft = '8px';
        toggleContainer.style.marginRight = '8px';
        toggleContainer.style.display = 'inline-flex';
        toggleContainer.style.alignItems = 'center';
        
        const isEnabled = localStorage.getItem('autoRouterEnabled') !== 'false';
        
        const activeBg = '#007acc';
        const inactiveBg = 'var(--vscode-checkbox-background, #3c3c3c)';
        const borderColor = 'var(--vscode-checkbox-border, #6b6b6b)';
        const thumbColor = 'var(--vscode-checkbox-foreground, #f0f0f0)';
        
        const label = document.createElement('label');
        label.className = 'auto-router-toggle-switch';
        label.style.position = 'relative';
        label.style.display = 'inline-flex';
        label.style.alignItems = 'center';
        label.style.gap = '6px';
        label.style.cursor = 'pointer';
        label.style.userSelect = 'none';
        label.style.fontSize = '11px';
        label.style.color = 'var(--vscode-descriptionForeground, #858585)';
        label.style.fontFamily = 'var(--vscode-font-family, sans-serif)';
        
        const labelText = document.createElement('span');
        labelText.textContent = 'Auto-Route';
        
        const bg = document.createElement('span');
        bg.className = 'auto-router-toggle-bg';
        bg.style.position = 'relative';
        bg.style.width = '28px';
        bg.style.height = '15px';
        bg.style.backgroundColor = isEnabled ? activeBg : inactiveBg;
        bg.style.border = '1px solid ' + (isEnabled ? activeBg : borderColor);
        bg.style.borderRadius = '9px';
        bg.style.transition = 'background-color 0.2s, border-color 0.2s';
        bg.style.display = 'inline-block';
        
        const thumb = document.createElement('span');
        thumb.className = 'auto-router-toggle-thumb';
        thumb.style.position = 'absolute';
        thumb.style.top = '1.5px';
        thumb.style.left = '2px';
        thumb.style.width = '10px';
        thumb.style.height = '10px';
        thumb.style.backgroundColor = thumbColor;
        thumb.style.borderRadius = '50%';
        thumb.style.transition = 'transform 0.2s';
        thumb.style.transform = isEnabled ? 'translateX(12px)' : 'none';
        
        bg.appendChild(thumb);
        label.appendChild(labelText);
        label.appendChild(bg);
        toggleContainer.appendChild(label);
        
        label.addEventListener('click', (e) => {
            e.preventDefault();
            const current = localStorage.getItem('autoRouterEnabled') !== 'false';
            const next = !current;
            localStorage.setItem('autoRouterEnabled', next ? 'true' : 'false');
            
            if (next) {
                bg.style.backgroundColor = activeBg;
                bg.style.borderColor = activeBg;
                thumb.style.transform = 'translateX(12px)';
            } else {
                bg.style.backgroundColor = inactiveBg;
                bg.style.borderColor = borderColor;
                thumb.style.transform = 'none';
            }
        });
        
        const mcpErrorBtn = container.querySelector('.text-yellow-500') || container.lastElementChild;
        if (mcpErrorBtn) {
            mcpErrorBtn.after(toggleContainer);
        } else {
            container.appendChild(toggleContainer);
        }
    }

    // Run immediately and start interval
    injectToggle();
    setInterval(injectToggle, 1000);
})();
