/**
 * DevOps Load Simulator & Traffic Tycoon
 * Final SRE Edition (Stability & Victory State)
 */

class RegionalNode {
    constructor(id, name, options = {}) {
        this.id = id;
        this.name = name;
        this.baseCapacity = options.capacity || 1000;
        this.capacity = this.baseCapacity;
        this.load = 0;
        this.activeRequests = 0;
        this.droppedRequests = 0;
        this.cachingActive = false;
        this.peakMultiplier = options.peakMultiplier || 1.0;
        this.recoveryRate = options.recoveryRate || 1.0;
        this.isDRVault = options.isDRVault || false;
    }

    update(incomingTraffic) {
        let adjustedTraffic = incomingTraffic * this.peakMultiplier;
        if (this.cachingActive) adjustedTraffic *= 0.6; // Improved caching

        this.activeRequests = adjustedTraffic;
        this.load = (this.activeRequests / this.capacity) * 100;

        if (this.activeRequests > this.capacity) {
            this.droppedRequests = this.activeRequests - this.capacity;
            this.load = 100;
        } else {
            this.droppedRequests = 0;
            this.activeRequests *= (1 - (0.1 * this.recoveryRate));
        }

        return { load: this.load, dropped: this.droppedRequests };
    }

    flush() {
        this.activeRequests = 0;
        this.load = 0;
        this.droppedRequests = 0;
    }

    scaleUp() {
        this.capacity *= 1.3; // Buffed scaling
    }
}

class GameEngine {
    constructor() {
        this.nodes = [
            new RegionalNode('us-east', 'US-East (Virginia)', { capacity: 1500 }),
            new RegionalNode('eu-west', 'EU-West (Frankfurt)', { capacity: 1200 }),
            new RegionalNode('in-chennai', 'IN-Chennai (Edge Hub)', { 
                capacity: 1000, peakMultiplier: 2.0, recoveryRate: 1.5 
            }),
            new RegionalNode('in-dharmapuri', 'IN-Dharmapuri (DR Vault)', { 
                capacity: 4000, isDRVault: true, peakMultiplier: 0.5 
            })
        ];

        this.activeNodeId = null;
        this.budget = 1000;
        this.systemHealth = 100;
        this.uptime = 0;
        this.globalTraffic = 0;
        this.totalDropped = 0;
        this.tickCount = 0;
        this.isGameOver = false;
        this.isStarted = false;
        this.isRoutingToVault = false;
        this.aiBalancerActive = false;
        
        this.history = { traffic: [], dropped: [] };
        this.adviceGiven = new Set();

        this.initUI();
        this.loadHighScores();
        this.setupThemeIntegration();
    }

    initUI() {
        const container = document.getElementById('nodes-container');
        container.innerHTML = '';
        this.nodes.forEach(node => {
            const card = document.createElement('div');
            card.id = `node-card-${node.id}`;
            card.className = 'bg-card border border-base rounded-xl p-4 cursor-pointer transition-all duration-300 hover:shadow-lg group relative overflow-hidden';
            card.innerHTML = `
                <!-- Target Indicator Badge -->
                <div id="target-badge-${node.id}" class="absolute top-0 right-0 bg-blue-600 text-white text-[8px] font-bold px-2 py-0.5 rounded-bl-lg transform translate-x-full transition-transform duration-300 z-10">
                    TARGETED
                </div>
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <h4 class="text-sm font-bold group-hover:text-blue-500 transition-colors">${node.name}</h4>
                        <div class="text-[10px] font-mono text-muted uppercase">${node.id.replace('-', ' ')} cluster</div>
                    </div>
                    <div id="status-dot-${node.id}" class="w-3 h-3 rounded-full bg-green-500 relative"></div>
                </div>
                
                <div class="space-y-2">
                    <div class="flex justify-between text-[10px] font-mono">
                        <span>CPU LOAD</span>
                        <span id="load-val-${node.id}">0%</span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div id="load-bar-${node.id}" class="h-full bg-green-500 transition-all duration-300" style="width: 0%"></div>
                    </div>
                </div>

                <div id="telemetry-${node.id}" class="mt-4 pt-4 border-t border-base opacity-0 max-h-0 transition-all duration-300 ease-in-out font-mono text-[9px] space-y-1 group-hover:opacity-100 group-hover:max-h-24">
                    <div class="flex justify-between">
                        <span class="text-muted">INGRESS PACKETS</span>
                        <span id="tel-ingress-${node.id}" class="text-blue-500">0</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-muted">LOCAL DROPPED</span>
                        <span id="tel-dropped-${node.id}" class="text-red-500">0</span>
                    </div>
                </div>
            `;
            card.onclick = () => this.selectNode(node.id);
            container.appendChild(card);
        });

        this.canvas = document.getElementById('traffic-chart');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    startGame() {
        this.isStarted = true;
        document.getElementById('intro-modal').classList.add('opacity-0', 'pointer-events-none');
        this.startLoop();
    }

    showHint(id, msg) {
        if (this.adviceGiven.has(id)) return;
        this.adviceGiven.add(id);

        const panel = document.getElementById('hint-panel');
        const text = document.getElementById('hint-text');
        text.innerText = msg;
        panel.classList.remove('opacity-0', 'translate-y-8', 'pointer-events-none');
        panel.classList.add('opacity-100', 'translate-y-0');
        
        this.log(`HQ COMMS: ${msg}`, 'text-indigo-400 font-bold');
    }

    dismissHint() {
        const panel = document.getElementById('hint-panel');
        panel.classList.add('opacity-0', 'translate-y-8', 'pointer-events-none');
        panel.classList.remove('opacity-100', 'translate-y-0');
    }

    selectNode(id) {
        this.activeNodeId = (this.activeNodeId === id) ? null : id;
        this.updateTargetingUI();
    }

    updateTargetingUI() {
        this.nodes.forEach(node => {
            const card = document.getElementById(`node-card-${node.id}`);
            const badge = document.getElementById(`target-badge-${node.id}`);
            if (node.id === this.activeNodeId) {
                card.classList.add('node-selected');
                badge.classList.remove('translate-x-full');
            } else {
                card.classList.remove('node-selected');
                badge.classList.add('translate-x-full');
            }
        });
        const label = document.getElementById('active-target-label');
        if (this.activeNodeId) {
            label.innerText = `TARGET: ${this.activeNodeId.toUpperCase()}`;
            label.classList.remove('hidden');
        } else {
            label.classList.add('hidden');
        }
    }

    triggerAction(type) {
        if (!this.isStarted || this.isGameOver) return;

        const costs = { autoScale: 400, caching: 250, flush: 100, routeDharmapuri: 600, aiBalancer: 800, processJobs: 0 };
        if (type !== 'processJobs' && this.budget < costs[type]) {
            this.log('INSUFFICIENT FUNDS.', 'text-amber-500');
            return;
        }

        const targetNode = this.nodes.find(n => n.id === this.activeNodeId);
        if (['autoScale', 'caching', 'flush', 'processJobs'].includes(type) && !targetNode) {
            this.log('ERROR: Select a target node.', 'text-red-400');
            return;
        }

        if (type !== 'processJobs') this.budget -= costs[type];

        switch(type) {
            case 'processJobs':
                this.budget += 150;
                targetNode.activeRequests += 300;
                this.log(`[REVENUE] $150 earned via ${targetNode.name}.`, 'text-emerald-400');
                break;
            case 'autoScale':
                targetNode.scaleUp();
                this.log(`[PROVISION] ${targetNode.name} capacity buffed.`, 'text-blue-400');
                break;
            case 'caching':
                targetNode.cachingActive = true;
                setTimeout(() => targetNode.cachingActive = false, 25000);
                this.log(`[EDGE] Caching layer hot on ${targetNode.name}.`, 'text-emerald-400');
                break;
            case 'flush':
                targetNode.flush();
                this.log(`[MAINTENANCE] Buffers purged on ${targetNode.name}.`, 'text-amber-400');
                break;
            case 'routeDharmapuri':
                this.isRoutingToVault = true;
                setTimeout(() => this.isRoutingToVault = false, 15000);
                this.log('[GLOBAL] DR Vault absorbing overflow.', 'text-purple-400');
                break;
            case 'aiBalancer':
                this.aiBalancerActive = true;
                setTimeout(() => this.aiBalancerActive = false, 40000);
                this.log('[SYSTEM] Predictive AI Balancer Online.', 'text-indigo-400');
                break;
        }
        this.updateBudgetUI();
    }

    update() {
        if (!this.isStarted || this.isGameOver) return;

        this.tickCount++;

        // HQ TACTICAL HINTS
        if (this.uptime === 5) this.showHint('h1', "SRE: We need capital. Target a node and 'Process Enterprise Batch' to earn $150 credits.");
        if (this.uptime === 12) this.showHint('h2', "SPIKE ALERT: Target IN-Chennai and 'Auto-Scale' immediately. Its 2x peak will crush us otherwise.");
        if (this.uptime === 32) this.showHint('h3', "PEAK CREST: Traffic hitting critical mass. Engage the 'Predictive AI Balancer' to save EU-West and US-East.");
        if (this.uptime === 60) this.showHint('h4', "MID-GAME STABILITY: Good work. Keep generating revenue. If health drops below 90%, use 'Flush Buffers' on your red nodes.");
        if (this.uptime === 100) this.showHint('h5', "FINAL STRETCH: 20 seconds to system stability. Don't let the matrix collapse now!");

        // WIN CONDITION
        if (this.uptime >= 120) this.winGame();

        const baseTraffic = 2000 + (this.uptime * 10); // Slightly harder
        const variance = Math.sin(this.tickCount / 50) * 1200;
        this.globalTraffic = Math.max(0, baseTraffic + variance + (Math.random() * 500));

        let currentDropped = 0;
        const activeNodes = this.nodes.filter(n => !n.isDRVault);
        
        let distribution = activeNodes.map(() => 1 / activeNodes.length);
        if (this.aiBalancerActive) {
            const headrooms = activeNodes.map(n => Math.max(0, n.capacity - n.activeRequests));
            const totalHeadroom = headrooms.reduce((a, b) => a + b, 0) || 1;
            distribution = headrooms.map(h => h / totalHeadroom);
        }

        this.nodes.forEach((node) => {
            let nodeTraffic = 0;
            if (!node.isDRVault) {
                const activeIdx = activeNodes.indexOf(node);
                nodeTraffic = this.globalTraffic * distribution[activeIdx];
            }
            if (this.isRoutingToVault && node.isDRVault) {
                nodeTraffic = this.totalDropped * 0.95;
            }
            const stats = node.update(nodeTraffic);
            currentDropped += stats.dropped;
        });

        this.totalDropped = currentDropped;
        if (this.totalDropped > 500) this.systemHealth -= 0.08;
        else if (this.systemHealth < 100) this.systemHealth += 0.02;

        // PUSH TO HISTORY (Fixes Graph)
        this.history.traffic.push(this.globalTraffic);
        this.history.dropped.push(this.totalDropped);
        if (this.history.traffic.length > 100) {
            this.history.traffic.shift();
            this.history.dropped.shift();
        }

        if (this.systemHealth <= 0) this.gameOver();
    }

    render() {
        if (!this.isStarted || this.isGameOver) return;

        this.nodes.forEach(node => {
            const loadBar = document.getElementById(`load-bar-${node.id}`);
            const loadVal = document.getElementById(`load-val-${node.id}`);
            const statusDot = document.getElementById(`status-dot-${node.id}`);
            document.getElementById(`tel-ingress-${node.id}`).innerText = Math.round(node.activeRequests);
            document.getElementById(`tel-dropped-${node.id}`).innerText = Math.round(node.droppedRequests);

            const loadPercent = Math.min(100, node.load);
            loadBar.style.width = `${loadPercent}%`;
            loadVal.innerText = `${Math.round(loadPercent)}%`;

            let color = '#22c55e';
            if (loadPercent > 70) color = '#f59e0b';
            if (loadPercent > 90) color = '#ef4444';
            loadBar.style.backgroundColor = color;
            statusDot.style.backgroundColor = color;
        });

        document.getElementById('uptime-display').innerText = this.formatTime(this.uptime);
        document.getElementById('health-bar').style.width = `${this.systemHealth}%`;
        document.getElementById('health-percent').innerText = `${Math.round(this.systemHealth)}%`;
        document.getElementById('req-per-sec').innerText = Math.round(this.globalTraffic).toLocaleString();
        document.getElementById('packet-loss').innerText = `${((this.totalDropped / (this.globalTraffic || 1)) * 100).toFixed(1)}%`;
        
        this.drawChart();
    }

    drawChart() {
        const { ctx, canvas, history } = this;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const padding = 40;
        const width = canvas.width - padding * 2;
        const height = canvas.height - padding * 2;
        const maxVal = 6000;

        // Grid Lines
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border-color');
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
            const y = padding + (height / 4) * i;
            ctx.moveTo(padding, y); ctx.lineTo(canvas.width - padding, y);
        }
        ctx.stroke();

        this.drawLine(history.traffic, '#3b82f6', maxVal);
        this.drawLine(history.dropped, '#ef4444', maxVal);
    }

    drawLine(data, color, maxVal) {
        if (data.length < 2) return;
        const { ctx, canvas } = this;
        const padding = 40;
        const width = canvas.width - padding * 2;
        const height = canvas.height - padding * 2;

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        data.forEach((val, i) => {
            const x = padding + (width / 100) * i;
            const y = canvas.height - padding - (val / maxVal) * height;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
    }

    winGame() {
        this.isGameOver = true;
        this.saveScore();
        this.showFinalStatus(true, "VICTORY: SYSTEM STABLE", "The global matrix has stabilized. You have successfully navigated the peak surge with zero critical failures. Stability achieved.");
    }

    gameOver() {
        this.isGameOver = true;
        this.saveScore();
        this.showFinalStatus(false, "OUTAGE: CRITICAL FAILURE", `System backbone collapsed at ${this.formatTime(this.uptime)}. Distributed nodes have entered safe-mode lockdown.`);
    }

    showFinalStatus(isWin, title, body) {
        const overlay = document.getElementById('status-overlay');
        const card = document.getElementById('status-card');
        const icon = document.getElementById('status-icon');
        
        document.getElementById('status-title').innerText = title;
        document.getElementById('status-body').innerText = body;
        
        if (isWin) {
            card.className = "bg-card border border-emerald-500/30 max-w-md w-full p-8 rounded-2xl shadow-2xl text-center";
            icon.className = "w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 text-3xl mb-6 mx-auto";
            icon.innerHTML = '<i class="fas fa-check-circle"></i>';
        } else {
            card.className = "bg-card border border-red-500/30 max-w-md w-full p-8 rounded-2xl shadow-2xl text-center";
            icon.className = "w-16 h-16 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-500 text-3xl mb-6 mx-auto";
            icon.innerHTML = '<i class="fas fa-times-circle"></i>';
        }
        
        overlay.classList.remove('opacity-0', 'pointer-events-none');
        overlay.classList.add('opacity-100');
    }

    saveScore() {
        const scores = JSON.parse(localStorage.getItem('devops-tycoon-scores') || '[]');
        scores.push({ uptime: this.uptime, date: new Date().toLocaleDateString() });
        scores.sort((a, b) => b.uptime - a.uptime);
        localStorage.setItem('devops-tycoon-scores', JSON.stringify(scores.slice(0, 5)));
        this.loadHighScores();
    }

    loadHighScores() {
        const scores = JSON.parse(localStorage.getItem('devops-tycoon-scores') || '[]');
        if (scores.length > 0) document.getElementById('best-uptime-display').innerText = this.formatTime(scores[0].uptime);
    }

    showLeaderboard() {
        const scores = JSON.parse(localStorage.getItem('devops-tycoon-scores') || '[]');
        const list = document.getElementById('leaderboard-list');
        list.innerHTML = scores.map((s, i) => `
            <div class="flex justify-between items-center p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <span class="font-bold text-blue-500">#${i+1}</span>
                <span class="font-mono">${this.formatTime(s.uptime)}</span>
                <span class="text-[10px] text-muted">${s.date}</span>
            </div>
        `).join('') || '<div class="text-center text-muted text-xs">No archives found.</div>';
        document.getElementById('leaderboard-modal').classList.remove('opacity-0', 'pointer-events-none');
        document.getElementById('leaderboard-modal').classList.add('opacity-100');
    }

    formatTime(s) {
        const m = Math.floor(s / 60).toString().padStart(2, '0');
        const sc = (s % 60).toString().padStart(2, '0');
        return `00:${m}:${sc}`;
    }

    startLoop() {
        const tick = () => {
            this.update();
            this.render();
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        setInterval(() => {
            if (this.isStarted && !this.isGameOver) {
                this.uptime++;
                this.budget += 20;
                this.updateBudgetUI();
            }
        }, 1000);
    }

    updateBudgetUI() { document.getElementById('budget-display').innerText = `$${Math.floor(this.budget).toLocaleString()}`; }
    resizeCanvas() { 
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    log(msg, colorClass = 'text-green-500') {
        const console = document.getElementById('console-output');
        const div = document.createElement('div');
        div.className = colorClass;
        div.innerText = `[${this.formatTime(this.uptime)}] ${msg}`;
        console.appendChild(div);
        console.scrollTop = console.scrollHeight;
    }

    setupThemeIntegration() {
        const toggleBtn = document.getElementById('theme-toggle-btn');
        const applyTheme = (theme) => {
            document.documentElement.classList.toggle('dark', theme === 'dark');
            localStorage.setItem('jb-portfolio-theme', theme);
        };
        toggleBtn.onclick = () => applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
        applyTheme(localStorage.getItem('jb-portfolio-theme') || 'light');
    }
}

const game = new GameEngine();
