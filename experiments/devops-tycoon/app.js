/**
 * DevOps Load Simulator & Traffic Tycoon
 * Production Refactor - Targeted Control & Portfolio Integration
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
        if (this.cachingActive) adjustedTraffic *= 0.7;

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
        this.capacity *= 1.2;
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
                capacity: 3000, isDRVault: true, peakMultiplier: 0.5 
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
        this.isRoutingToVault = false;
        this.aiBalancerActive = false;
        
        this.cooldowns = { flush: 0 };
        this.history = { traffic: [], dropped: [] };

        this.initUI();
        this.startLoop();
        this.setupThemeIntegration();
    }

    initUI() {
        const container = document.getElementById('nodes-container');
        this.nodes.forEach(node => {
            const card = document.createElement('div');
            card.id = `node-card-${node.id}`;
            card.className = 'bg-card border border-base rounded-xl p-4 cursor-pointer transition-all duration-300 hover:shadow-lg group relative overflow-hidden';
            card.innerHTML = `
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

                <!-- Telemetry Block (Revealed on Hover) -->
                <div id="telemetry-${node.id}" class="mt-4 pt-4 border-t border-base opacity-0 max-h-0 transition-all duration-300 ease-in-out font-mono text-[9px] space-y-1 group-hover:opacity-100 group-hover:max-h-24">
                    <div class="flex justify-between">
                        <span class="text-muted">INGRESS PACKETS</span>
                        <span id="tel-ingress-${node.id}" class="text-blue-500">0</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-muted">LOCAL DROPPED</span>
                        <span id="tel-dropped-${node.id}" class="text-red-500">0</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-muted">RECOVERY DAMPING</span>
                        <span class="text-emerald-500">x${node.recoveryRate.toFixed(1)}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-muted">PEAK MULTIPLIER</span>
                        <span class="text-amber-500">x${node.peakMultiplier.toFixed(1)}</span>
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

    selectNode(id) {
        if (this.activeNodeId === id) {
            this.activeNodeId = null; // Deselect
        } else {
            this.activeNodeId = id;
        }
        this.updateTargetingUI();
    }

    updateTargetingUI() {
        this.nodes.forEach(node => {
            const card = document.getElementById(`node-card-${node.id}`);
            if (node.id === this.activeNodeId) {
                card.classList.remove('border-base');
                card.classList.add('border-blue-500', 'shadow-[0_0_12px_rgba(59,130,246,0.15)]', 'bg-blue-500/[0.02]');
            } else {
                card.classList.remove('border-blue-500', 'shadow-[0_0_12px_rgba(59,130,246,0.15)]', 'bg-blue-500/[0.02]');
                card.classList.add('border-base');
            }
        });

        const label = document.getElementById('active-target-label');
        const hint = document.getElementById('command-mode-hint');
        if (this.activeNodeId) {
            const node = this.nodes.find(n => n.id === this.activeNodeId);
            label.innerText = `TARGET: ${node.id.toUpperCase()}`;
            label.classList.remove('hidden');
            hint.innerText = "Commands will target selected node";
        } else {
            label.classList.add('hidden');
            hint.innerText = "Target a node for local actions";
        }
    }

    setupThemeIntegration() {
        const toggleBtn = document.getElementById('theme-toggle-btn');
        const logo = document.getElementById('nav-logo');
        
        const applyTheme = (theme) => {
            if (theme === 'dark') {
                document.documentElement.classList.add('dark');
                logo.style.filter = 'invert(1) brightness(2)';
            } else {
                document.documentElement.classList.remove('dark');
                logo.style.filter = 'none';
            }
            localStorage.setItem('jb-portfolio-theme', theme);
            setTimeout(() => this.resizeCanvas(), 50); // Refresh chart colors
        };

        toggleBtn.onclick = () => {
            const isDark = document.documentElement.classList.contains('dark');
            applyTheme(isDark ? 'light' : 'dark');
        };

        // Initial Sync
        applyTheme(localStorage.getItem('jb-portfolio-theme') || 'light');
    }

    triggerAction(type) {
        const costs = { autoScale: 400, caching: 250, flush: 100, routeDharmapuri: 600, aiBalancer: 800 };
        if (this.budget < costs[type]) {
            this.log('INSUFFICIENT FUNDS: Command rejected.', 'text-amber-500');
            return;
        }

        // Target check
        const targetNode = this.activeNodeId ? this.nodes.find(n => n.id === this.activeNodeId) : null;
        
        if (['autoScale', 'caching', 'flush'].includes(type) && !targetNode) {
            this.log('ERROR: No target node selected for local command.', 'text-red-400');
            return;
        }

        // Cooldown check for flush
        if (type === 'flush' && this.cooldowns.flush > 0) {
            this.log('ERROR: Flush buffer cooling down.', 'text-amber-400');
            return;
        }

        this.budget -= costs[type];
        this.updateBudgetUI();

        switch(type) {
            case 'autoScale':
                targetNode.scaleUp();
                this.log(`[PROVISION] ${targetNode.name} expanded. New capacity: ${Math.round(targetNode.capacity)} req/s`, 'text-blue-400');
                break;
            case 'caching':
                targetNode.cachingActive = true;
                this.log(`[EDGE] Caching layer deployed to ${targetNode.name}.`, 'text-emerald-400');
                setTimeout(() => {
                    targetNode.cachingActive = false;
                    this.log(`[INFO] Caching expired for ${targetNode.name}.`, 'text-muted');
                }, 30000);
                break;
            case 'flush':
                targetNode.flush();
                this.startCooldown('flush', 20000);
                this.log(`[MAINTENANCE] Emergency buffer flush on ${targetNode.name}.`, 'text-amber-400');
                break;
            case 'routeDharmapuri':
                this.isRoutingToVault = true;
                this.log('[GLOBAL] Routing overflow traffic to IN-Dharmapuri DR Vault.', 'text-purple-400');
                setTimeout(() => {
                    this.isRoutingToVault = false;
                    this.log('[INFO] DR Vault overflow routing normalized.', 'text-muted');
                }, 15000);
                break;
            case 'aiBalancer':
                this.aiBalancerActive = true;
                this.log('[SYSTEM] Predictive AI Load Balancer engaged. Optimizing global routes.', 'text-indigo-400');
                setTimeout(() => {
                    this.aiBalancerActive = false;
                    this.log('[INFO] AI Load Balancer session ended.', 'text-muted');
                }, 45000);
                break;
        }
    }

    startCooldown(type, ms) {
        this.cooldowns[type] = ms;
        const btn = document.getElementById(`${type}-btn`);
        const bar = document.getElementById(`${type}-cooldown-bar`);
        
        btn.classList.add('opacity-50', 'cursor-not-allowed');
        
        const start = Date.now();
        const interval = setInterval(() => {
            const elapsed = Date.now() - start;
            const progress = (elapsed / ms) * 100;
            bar.style.width = `${100 - progress}%`;

            if (elapsed >= ms) {
                clearInterval(interval);
                this.cooldowns[type] = 0;
                bar.style.width = '0%';
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
            }
        }, 100);
    }

    update() {
        this.tickCount++;
        const baseTraffic = 2000 + (this.uptime * 5);
        const variance = Math.sin(this.tickCount / 50) * 1000;
        this.globalTraffic = Math.max(0, baseTraffic + variance + (Math.random() * 500));

        let currentDropped = 0;
        const activeNodes = this.nodes.filter(n => !n.isDRVault);
        
        // Traffic Distribution Logic
        let distribution = activeNodes.map(() => 1 / activeNodes.length);

        if (this.aiBalancerActive) {
            // Smart Distribution: Give more traffic to nodes with higher available headroom
            const headrooms = activeNodes.map(n => Math.max(0, n.capacity - n.activeRequests));
            const totalHeadroom = headrooms.reduce((a, b) => a + b, 0) || 1;
            distribution = headrooms.map(h => h / totalHeadroom);
        }

        this.nodes.forEach((node, idx) => {
            let nodeTraffic = 0;
            if (!node.isDRVault) {
                const activeIdx = activeNodes.indexOf(node);
                nodeTraffic = this.globalTraffic * distribution[activeIdx];
            }

            if (this.isRoutingToVault && node.isDRVault) {
                nodeTraffic = this.totalDropped * 0.9;
            }
            const stats = node.update(nodeTraffic);
            currentDropped += stats.dropped;
        });

        this.totalDropped = currentDropped;
        
        if (this.totalDropped > 500) this.systemHealth -= 0.05;
        else if (this.systemHealth < 100) this.systemHealth += 0.01;

        if (this.systemHealth <= 0) this.gameOver();

        this.history.traffic.push(this.globalTraffic);
        this.history.dropped.push(this.totalDropped);
        if (this.history.traffic.length > 100) {
            this.history.traffic.shift();
            this.history.dropped.shift();
        }
    }

    render() {
        this.nodes.forEach(node => {
            const loadBar = document.getElementById(`load-bar-${node.id}`);
            const loadVal = document.getElementById(`load-val-${node.id}`);
            const statusDot = document.getElementById(`status-dot-${node.id}`);
            
            // Update Telemetry (Hover)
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
            if (loadPercent > 90) statusDot.classList.add('pulse-active');
            else statusDot.classList.remove('pulse-active');
        });

        document.getElementById('uptime-display').innerText = this.formatTime(this.uptime);
        document.getElementById('health-bar').style.width = `${this.systemHealth}%`;
        document.getElementById('health-percent').innerText = `${Math.round(this.systemHealth)}%`;
        document.getElementById('req-per-sec').innerText = Math.round(this.globalTraffic).toLocaleString();
        document.getElementById('packet-loss').innerText = `${((this.totalDropped / (this.globalTraffic || 1)) * 100).toFixed(1)}%`;
        document.getElementById('global-load').innerText = `${Math.round(this.nodes.reduce((a, b) => a + b.load, 0) / this.nodes.length)}%`;

        this.drawChart();
    }

    drawChart() {
        const { ctx, canvas, history } = this;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const styles = window.getComputedStyle(document.documentElement);
        const borderColor = styles.getPropertyValue('--border-color').trim();
        const blue = '#3b82f6';
        const red = '#ef4444';

        const padding = 40;
        const width = canvas.width - padding * 2;
        const height = canvas.height - padding * 2;
        const maxVal = 6000;

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
            const y = padding + (height / 4) * i;
            ctx.moveTo(padding, y);
            ctx.lineTo(canvas.width - padding, y);
        }
        ctx.stroke();

        this.drawLine(history.traffic, blue, maxVal);
        this.drawLine(history.dropped, red, maxVal);
    }

    drawLine(data, color, maxVal) {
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
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
    }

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

    updateBudgetUI() {
        document.getElementById('budget-display').innerText = `$${Math.floor(this.budget).toLocaleString()}`;
    }

    formatTime(s) {
        const h = Math.floor(s / 3600).toString().padStart(2, '0');
        const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
        const sc = (s % 60).toString().padStart(2, '0');
        return `${h}:${m}:${sc}`;
    }

    startLoop() {
        const tick = () => {
            if (this.isGameOver) return;
            this.update();
            this.render();
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        setInterval(() => {
            if (this.isGameOver) return;
            this.uptime++;
            this.budget += 15;
            this.updateBudgetUI();
        }, 1000);
    }

    gameOver() {
        this.isGameOver = true;
        this.log('CRITICAL: TOTAL SYSTEM COLLAPSE.', 'text-red-600 font-bold');
        alert('System Outage! Final Uptime: ' + this.formatTime(this.uptime));
        location.reload();
    }
}

const game = new GameEngine();
