/**
 * Transformer Attention Sandbox Engine
 * High-Contrast Dynamic Palette Mapping with Simple English Explanations
 */

class AttentionSandbox {
    constructor() {
        // Core Visual Bindings
        this.promptInput = document.getElementById('prompt-input');
        this.runBtn = document.getElementById('run-btn');
        this.headSelect = document.getElementById('head-select');
        this.speedSlider = document.getElementById('speed-slider');
        this.tokenizerStack = document.getElementById('tokenizer-stack');
        this.telemetryConsole = document.getElementById('telemetry-console');
        this.pipelineProgress = document.getElementById('pipeline-progress');
        this.analogyDisplay = document.getElementById('analogy-display');
        
        this.embCanvas = document.getElementById('embedding-canvas');
        this.embCtx = this.embCanvas.getContext('2d');
        
        this.attCanvas = document.getElementById('attention-canvas');
        this.attCtx = this.attCanvas.getContext('2d');

        // State Machine Cache
        this.tokens = [];
        this.embeddings = []; 
        this.weights = []; 
        this.isProcessing = false;
        this.hoveredTokenIndex = -1;
        this.devicePixelRatio = window.devicePixelRatio || 1;
        
        // Runtime Colors Configuration Object
        this.colors = { text: '#000', muted: '#666', primary: '#6d28d9', activeLine: 'rgba(109,40,217,0.4)', grid: '#eee' };
        this.evaluateSystemTheme();

        // Bootstrapping Engine
        this.resize();
        window.addEventListener('resize', () => {
            this.resize();
            this.computeEmbeddings();
        });
        
        // Dynamic Palette Transition Observer
        const themeObserver = new MutationObserver(() => this.evaluateSystemTheme());
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        this.initEvents();
        this.animate();

        setTimeout(() => this.processInput(), 200);
    }

    evaluateSystemTheme() {
        const isDark = document.documentElement.classList.contains('dark');
        if (isDark) {
            this.colors = {
                text: '#f8fafc',
                muted: '#64748b',
                primary: '#a78bfa',
                secondary: '#f472b6',
                gridLines: 'rgba(167,139,250,0.18)', // High Visibility Light Vector Web
                baseLine: 'rgba(148,163,184,0.08)',
                nodeBg: '#1e293b'
            };
        } else {
            this.colors = {
                text: '#0f172a',
                muted: '#64748b',
                primary: '#4c1d95',
                secondary: '#be185d',
                gridLines: 'rgba(76,29,149,0.22)',  // High Contrast Dark Vector Web
                baseLine: 'rgba(15,23,42,0.06)',
                nodeBg: '#e2e8f0'
            };
        }
    }

    resize() {
        const dpr = this.devicePixelRatio;
        [this.embCanvas, this.attCanvas].forEach(canvas => {
            const displayW = canvas.parentElement.clientWidth;
            const displayH = canvas.parentElement.clientHeight;
            canvas.width = displayW * dpr;
            canvas.height = displayH * dpr;
            canvas.style.width = displayW + 'px';
            canvas.style.height = displayH + 'px';
        });
    }

    initEvents() {
        this.runBtn.addEventListener('click', () => this.processInput());
        this.promptInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.processInput();
        });
        this.headSelect.addEventListener('change', () => {
            this.updateAnalogyText();
            this.log(`Lens view re-indexed: [${this.headSelect.value.toUpperCase()}]`, 'MATRIX');
            this.computeWeights();
        });

        const trackMouse = (e) => {
            const rect = this.attCanvas.getBoundingClientRect();
            const mx = (e.clientX - rect.left) * this.devicePixelRatio;
            const my = (e.clientY - rect.top) * this.devicePixelRatio;
            this.handleHoverDetection(mx, my);
        };

        this.attCanvas.addEventListener('mousemove', trackMouse);
        this.attCanvas.addEventListener('mouseleave', () => { this.hoveredTokenIndex = -1; });
    }

    updateAnalogyText() {
        const lens = this.headSelect.value;
        let explanation = "";
        
        if (lens === 'syntactic') {
            explanation = "🎨 **Grammar Rules Analogy:** The model connects actions to targets. It tracks how descriptors (like *heavy* or *dark*) lock focus directly onto the items they modify.";
        } else if (lens === 'semantic') {
            explanation = "🧠 **Concept Matching Analogy:** The AI groups words belonging to the same story. Notice how *keys*, *opened*, and *lock* form an invisible connection loop because they describe a unlock sequence.";
        } else if (lens === 'positional') {
            explanation = "📏 **Proximity Bias Analogy:** The model defaults to observing direct neighbors. Words that are sitting physically close together look at each other first.";
        } else {
            explanation = "🎲 **Stochastic Exploration Analogy:** This simulates raw potential. Before the network practices learning patterns, connections fire like randomized biological synapses.";
        }
        
        this.analogyDisplay.innerHTML = explanation;
    }

    log(msg, type = 'INFO') {
        const classes = { 'INFO': 'text-slate-400', 'SUCCESS': 'text-emerald-500 font-bold', 'COMPUTE': 'text-violet-500', 'MATRIX': 'text-fuchsia-500' };
        const row = document.createElement('div');
        row.className = `${classes[type] || 'text-vpText'} transition-all duration-100`;
        row.innerHTML = `<span class="opacity-40 font-mono">[${type}]</span> ${msg}`;
        this.telemetryConsole.appendChild(row);
        this.telemetryConsole.scrollTop = this.telemetryConsole.scrollHeight;
        if (this.telemetryConsole.children.length > 40) this.telemetryConsole.removeChild(this.telemetryConsole.firstChild);
    }

    async processInput() {
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        const text = this.promptInput.value.trim();
        if (!text) { this.isProcessing = false; return; }

        this.log(`Streaming sentence vectors into active sandbox pipeline...`, 'INFO');
        this.pipelineProgress.style.width = '10%';
        
        this.tokens = text.split(/\s+/);
        this.renderTokenUIElements();
        this.updateAnalogyText();
        
        await this.delay(250);
        this.pipelineProgress.style.width = '40%';
        this.computeEmbeddings();
        
        await this.delay(250);
        this.pipelineProgress.style.width = '75%';
        this.computeWeights();
        
        await this.delay(200);
        this.pipelineProgress.style.width = '100%';
        this.log(`Matrix nodes stabilized. Canvas interactive vectors refreshed successfully.`, 'SUCCESS');
        
        this.isProcessing = false;
    }

    renderTokenUIElements() {
        this.tokenizerStack.innerHTML = '';
        this.tokens.forEach((token, index) => {
            const chip = document.createElement('div');
            chip.className = 'token-chip px-2.5 py-1 bg-vpBg border border-vpBorder rounded-lg text-xs font-mono font-bold text-vpText shadow-xs flex items-center gap-1.5 cursor-crosshair';
            chip.innerHTML = `<span class="text-violet-500 dark:text-violet-400 text-[10px] opacity-60">${index}</span><span>${token}</span>`;
            
            chip.addEventListener('mouseenter', () => { this.hoveredTokenIndex = index; });
            chip.addEventListener('mouseleave', () => { this.hoveredTokenIndex = -1; });
            this.tokenizerStack.appendChild(chip);
        });
    }

    computeEmbeddings() {
        const w = this.embCanvas.width;
        const h = this.embCanvas.height;
        const padding = 70 * this.devicePixelRatio;
        
        this.embeddings = this.tokens.map((token, index) => {
            let seed = token.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) + index * 24;
            const rng = () => { const x = Math.sin(seed++) * 10000; return x - Math.floor(x); };
            
            return {
                x: padding + rng() * (w - padding * 2),
                y: padding + (0.15 + rng() * 0.55) * (h - padding * 2),
                label: token
            };
        });
    }

    computeWeights() {
        const n = this.tokens.length;
        this.weights = Array(n).fill(0).map(() => Array(n).fill(0));
        const lens = this.headSelect.value;

        for (let i = 0; i < n; i++) {
            let sum = 0;
            const scores = [];

            for (let j = 0; j < n; j++) {
                let score = 0.1;
                if (lens === 'syntactic') {
                    score = Math.exp(-Math.abs(i - j) * 0.9);
                    if ((this.tokens[i].match(/keys|lock/i) && this.tokens[j].match(/opened/i))) score += 2.0;
                } else if (lens === 'semantic') {
                    const triggers = /keys|lock|opened|heavy|dark/i;
                    score = (triggers.test(this.tokens[i]) && triggers.test(this.tokens[j])) ? 2.4 : 0.2;
                } else if (lens === 'positional') {
                    score = Math.abs(i - j) === 1 ? 2.5 : (i === j ? 1.0 : 0.1);
                } else {
                    score = Math.abs(Math.sin(i * 13 + j * 37)) * 2;
                }
                const exp = Math.exp(score);
                scores.push(exp);
                sum += exp;
            }
            for (let j = 0; j < n; j++) this.weights[i][j] = scores[j] / (sum || 1);
        }
    }

    handleHoverDetection(mx, my) {
        const n = this.tokens.length;
        if (n === 0) return;

        const margin = 90 * this.devicePixelRatio;
        const intervalX = (this.attCanvas.width - margin * 2) / (n - 1 || 1);
        const topY = 110 * this.devicePixelRatio;
        const bottomY = this.attCanvas.height - 110 * this.devicePixelRatio;
        
        let match = -1;
        for (let i = 0; i < n; i++) {
            const cx = margin + i * intervalX;
            if (Math.hypot(mx - cx, my - topY) < 30 * this.devicePixelRatio || Math.hypot(mx - cx, my - bottomY) < 30 * this.devicePixelRatio) {
                match = i;
                break;
            }
        }
        if (match !== this.hoveredTokenIndex) this.hoveredTokenIndex = match;
    }

    animate() {
        this.renderEmbeddingSpace();
        this.renderAttentionSpace();
        requestAnimationFrame(() => this.animate());
    }

    renderEmbeddingSpace() {
        const ctx = this.embCtx;
        const w = this.embCanvas.width;
        const h = this.embCanvas.height;
        ctx.clearRect(0, 0, w, h);
        if (this.embeddings.length === 0) return;

        const time = Date.now() / 1600;

        // PART 1: Draw High-Contrast Structural Proximity Association Lines
        this.embeddings.forEach((node, i) => {
            const dx = Math.sin(time + i * 2) * (5 * this.devicePixelRatio);
            const dy = Math.cos(time + i * 3) * (3 * this.devicePixelRatio);
            const x1 = node.x + dx;
            const y1 = node.y + dy;
            const active = (i === this.hoveredTokenIndex);

            this.embeddings.forEach((peer, j) => {
                if (i === j) return;
                const dist = Math.hypot(node.x - peer.x, node.y - peer.y);
                const maxDist = 240 * this.devicePixelRatio;

                if (dist < maxDist) {
                    const x2 = peer.x + Math.sin(time + j * 2) * (5 * this.devicePixelRatio);
                    const y2 = peer.y + Math.cos(time + j * 3) * (3 * this.devicePixelRatio);
                    const proximityAlpha = (1 - dist / maxDist);

                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                    
                    // High visibility styling fix across light and dark frames
                    if (active) {
                        ctx.strokeStyle = `rgba(219, 39, 119, ${0.45 * proximityAlpha})`;
                        ctx.lineWidth = 2.5 * this.devicePixelRatio;
                    } else {
                        ctx.strokeStyle = this.colors.gridLines; // Uses contrast calculated tokens
                        ctx.lineWidth = 1 * this.devicePixelRatio;
                    }
                    ctx.stroke();
                }
            });
        });

        // PART 2: Render Top-Tier Interface Nodes
        this.embeddings.forEach((node, i) => {
            const active = (i === this.hoveredTokenIndex);
            const x = node.x + Math.sin(time + i * 2) * (5 * this.devicePixelRatio);
            const y = node.y + Math.cos(time + i * 3) * (3 * this.devicePixelRatio);

            ctx.beginPath();
            ctx.arc(x, y, 6 * this.devicePixelRatio, 0, Math.PI * 2);
            ctx.fillStyle = active ? '#db2777' : this.colors.primary;
            ctx.fill();

            ctx.fillStyle = this.colors.text;
            ctx.font = `bold ${Math.floor(11 * this.devicePixelRatio)}px "JetBrains Mono"`;
            ctx.textAlign = 'center';
            ctx.fillText(node.label, x, y - (14 * this.devicePixelRatio));
        });
    }

    renderAttentionSpace() {
        const ctx = this.attCtx;
        const w = this.attCanvas.width;
        const h = this.attCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const n = this.tokens.length;
        if (n === 0 || this.weights.length === 0) return;

        const margin = 90 * this.devicePixelRatio;
        const intervalX = (w - margin * 2) / (n - 1 || 1);
        const topY = 110 * this.devicePixelRatio;
        const bottomY = h - 110 * this.devicePixelRatio;

        // Render connection pathways
        for (let i = 0; i < n; i++) {
            const qx = margin + i * intervalX;
            for (let j = 0; j < n; j++) {
                const kx = margin + j * intervalX;
                const weight = this.weights[i][j] || 0;
                
                let alpha = weight * 0.85;
                let stroke = this.colors.primary;

                if (this.hoveredTokenIndex !== -1) {
                    if (this.hoveredTokenIndex === j) {
                        alpha = weight * 1.6; stroke = '#db2777'; // Core recipient link
                    } else if (this.hoveredTokenIndex === i) {
                        alpha = weight * 1.4; stroke = '#7c3aed'; // Sender tracking link
                    } else {
                        alpha = weight * 0.04; // Isolate and mute background data noise
                    }
                }

                if (alpha > 0.005) {
                    ctx.beginPath();
                    ctx.moveTo(qx, topY);
                    ctx.bezierCurveTo(qx, (topY + bottomY) / 2, kx, (topY + bottomY) / 2, kx, bottomY);
                    ctx.strokeStyle = stroke;
                    ctx.globalAlpha = Math.min(alpha, 1.0);
                    ctx.lineWidth = (1 + weight * 11) * this.devicePixelRatio;
                    ctx.stroke();
                }
            }
        }
        ctx.globalAlpha = 1.0;

        // Build upper and lower terminal node arrays
        for (let i = 0; i < n; i++) {
            const x = margin + i * intervalX;
            const active = (this.hoveredTokenIndex === i);
            
            [topY, bottomY].forEach((y, side) => {
                ctx.beginPath();
                ctx.arc(x, y, 5 * this.devicePixelRatio, 0, Math.PI * 2);
                ctx.fillStyle = active ? '#db2777' : (side === 0 ? this.colors.primary : this.colors.muted);
                ctx.fill();

                ctx.font = `bold ${Math.floor(10 * this.devicePixelRatio)}px "JetBrains Mono"`;
                ctx.fillStyle = active ? '#db2777' : this.colors.text;
                ctx.textAlign = 'center';
                ctx.fillText(this.tokens[i], x, side === 0 ? y - (14 * this.devicePixelRatio) : y + (22 * this.devicePixelRatio));
            });
        }
    }

    delay(ms) {
        const scalar = parseFloat(this.speedSlider.value) || 1.0;
        return new Promise(r => setTimeout(r, ms / scalar));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.transformerSandboxEnvironment = new AttentionSandbox();
});