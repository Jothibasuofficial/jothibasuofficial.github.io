class AudioEngine {
    constructor() {
        this.ctx = null;
        this.isInitialized = false;
        this.masterGain = null;
    }

    init() {
        if (this.isInitialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        
        this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
        
        this.startMotivationalBGM();
        
        this.isInitialized = true;
        document.getElementById('audio-status').innerText = 'AUDIO_SYNC: ONLINE';
    }

    startMotivationalBGM() {
        const scheduleNextMeasure = (startTime) => {
            
            const progressions = [
                [220.00, 261.63, 329.63], // A3, C4, E4 (Inspirational minor opening)
                [174.61, 261.63, 349.23], // F3, C4, F4 (Uplifting shift)
                [261.63, 329.63, 392.00], // C4, E4, G4 (Triumphant resolution)
                [196.00, 293.66, 392.00]  // G3, D4, G4 (Driving energy)
            ];
            
            const measureLength = 6.0; 
            const currentChordIdx = Math.floor(startTime / measureLength) % progressions.length;
            const chord = progressions[currentChordIdx];

            chord.forEach((freq) => {
                const padOsc = this.ctx.createOscillator();
                const padGain = this.ctx.createGain();
                const padFilter = this.ctx.createBiquadFilter();

                padOsc.type = 'triangle'; // Pure, warm tone
                padOsc.frequency.setValueAtTime(freq, startTime);

                padFilter.type = 'lowpass';
                padFilter.frequency.setValueAtTime(500, startTime);

                
                padGain.gain.setValueAtTime(0, startTime);
                padGain.gain.linearRampToValueAtTime(0.04, startTime + 1.5);
                padGain.gain.setValueAtTime(0.04, startTime + measureLength - 1.5);
                padGain.gain.linearRampToValueAtTime(0, startTime + measureLength);

                padOsc.connect(padFilter);
                padFilter.connect(padGain);
                padGain.connect(this.masterGain);

                padOsc.start(startTime);
                padOsc.stop(startTime + measureLength);
            });

            
            const notePattern = [0, 1, 2, 1, 2, 0, 1, 2]; 
            const noteSpeed = 0.375; 

            for (let i = 0; i < 16; i++) {
                const noteTime = startTime + (i * noteSpeed);
                const chordTone = chord[notePattern[i % notePattern.length]];
                
                
                const octaveMultiplier = i >= 8 ? 2 : 1; 
                const targetFreq = chordTone * octaveMultiplier;

                const arpOsc = this.ctx.createOscillator();
                const arpGain = this.ctx.createGain();
                const arpFilter = this.ctx.createBiquadFilter();

                arpOsc.type = 'sine'; // Glassy, clean bell-like sound
                arpOsc.frequency.setValueAtTime(targetFreq, noteTime);

                arpFilter.type = 'lowpass';
                arpFilter.frequency.setValueAtTime(800, noteTime);

                
                arpGain.gain.setValueAtTime(0, noteTime);
                arpGain.gain.linearRampToValueAtTime(0.025, noteTime + 0.05);
                arpGain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.35);

                arpOsc.connect(arpFilter);
                arpFilter.connect(arpGain);
                arpGain.connect(this.masterGain);

                arpOsc.start(noteTime);
                arpOsc.stop(noteTime + 0.4);
            }

            
            setTimeout(() => {
                if (this.ctx && this.ctx.state !== 'suspended') {
                    scheduleNextMeasure(startTime + measureLength);
                }
            }, (measureLength * 1000) - 200);
        };

        scheduleNextMeasure(this.ctx.currentTime + 0.1);
    }

    triggerHover(velocity) {
        if (!this.isInitialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sine';
        const freq = 440 + (velocity * 0.8);
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.1, this.ctx.currentTime + 0.2);
        
        gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    }

    triggerImpact() {
        if (!this.isInitialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(120, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(45, this.ctx.currentTime + 0.4);
        
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.4);
    }
}

class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.ox = x;
        this.oy = y;
        this.vx = 0;
        this.vy = 0;
    }

    update(mouse, friction = 0.94, spring = 0.12) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 160) {
            const angle = Math.atan2(dy, dx);
            const force = (160 - dist) / 160;
            this.vx -= Math.cos(angle) * force * 12;
            this.vy -= Math.sin(angle) * force * 12;
        }

        this.vx += (this.ox - this.x) * spring;
        this.vy += (this.oy - this.y) * spring;
        
        this.vx *= friction;
        this.vy *= friction;
        
        this.x += this.vx;
        this.y += this.vy;
    }
}

class Engine {
    constructor() {
        this.canvas = document.getElementById('main-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.audio = new AudioEngine();
        this.mouse = { x: -1000, y: -1000, vx: 0, vy: 0, px: 0, py: 0 };
        this.points = [];
        this.gridSize = 3;
        this.spacing = 0;
        this.cells = Array(9).fill(null);
        this.turn = 'X';
        this.winner = null;
        this.lastTime = 0;
        this.screenShake = 0;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY - 64; // Adjust for header
            this.mouse.vx = this.mouse.x - this.mouse.px;
            this.mouse.vy = this.mouse.y - this.mouse.py;
            this.mouse.px = this.mouse.x;
            this.mouse.py = this.mouse.y;
            
            const velocity = Math.sqrt(this.mouse.vx ** 2 + this.mouse.vy ** 2);
            if (velocity > 8) this.audio.triggerHover(velocity);
        });

        this.canvas.addEventListener('mousedown', () => this.handleClick());

        document.getElementById('interaction-gate').addEventListener('click', (e) => {
            e.stopPropagation();
            this.audio.init();
            document.getElementById('interaction-gate').classList.add('hidden');
        });

        this.createGrid();
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight - 64;
        this.spacing = Math.min(this.canvas.width, this.canvas.height) * 0.22;
        this.createGrid();
    }

    createGrid() {
        this.points = [];
        const startX = this.canvas.width / 2 - this.spacing;
        const startY = this.canvas.height / 2 - this.spacing;

        for (let y = 0; y <= this.gridSize; y++) {
            for (let x = 0; x <= this.gridSize; x++) {
                this.points.push(new Point(startX + x * this.spacing, startY + y * this.spacing));
            }
        }
    }

    handleClick() {
        if (this.winner) {
            this.reset();
            return;
        }

        const startX = this.canvas.width / 2 - this.spacing;
        const startY = this.canvas.height / 2 - this.spacing;

        for (let i = 0; i < 9; i++) {
            const row = Math.floor(i / 3);
            const col = i % 3;
            const cx = startX + col * this.spacing + this.spacing / 2;
            const cy = startY + row * this.spacing + this.spacing / 2;

            const dx = this.mouse.x - cx;
            const dy = this.mouse.y - cy;
            if (Math.abs(dx) < this.spacing / 2 && Math.abs(dy) < this.spacing / 2) {
                if (!this.cells[i]) {
                    this.cells[i] = this.turn;
                    this.audio.triggerImpact();
                    this.screenShake = 25;
                    this.checkWinner();
                    this.turn = this.turn === 'X' ? 'O' : 'X';
                }
                break;
            }
        }
    }

    checkWinner() {
        const wins = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        for (const [a, b, c] of wins) {
            if (this.cells[a] && this.cells[a] === this.cells[b] && this.cells[a] === this.cells[c]) {
                this.winner = this.cells[a];
                return;
            }
        }

        if (!this.cells.includes(null)) this.winner = 'DRAW';
    }

    reset() {
        this.cells = Array(9).fill(null);
        this.winner = null;
        this.turn = 'X';
        this.audio.triggerImpact();
    }

    drawX(x, y, size) {
        this.ctx.beginPath();
        this.ctx.moveTo(x - size, y - size);
        this.ctx.lineTo(x + size, y + size);
        this.ctx.moveTo(x + size, y - size);
        this.ctx.lineTo(x - size, y + size);
        this.ctx.stroke();
    }

    drawO(x, y, size) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.stroke();
    }

    loop(time) {
        const dt = (time - this.lastTime) / 16.67;
        this.lastTime = time;

        const isDark = document.documentElement.classList.contains('dark');
        this.ctx.fillStyle = isDark ? 'rgba(5, 5, 5, 0.3)' : 'rgba(248, 250, 252, 0.3)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.screenShake > 0) {
            this.ctx.save();
            const shakeX = (Math.random() - 0.5) * this.screenShake;
            const shakeY = (Math.random() - 0.5) * this.screenShake;
            this.ctx.translate(shakeX, shakeY);
            this.screenShake *= 0.9;
        }

        // Update Physics
        this.points.forEach(p => p.update(this.mouse));

        // Draw Grid Lines
        this.ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
        this.ctx.lineWidth = 1.5;

        for (let i = 0; i < 4; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(this.points[i * 4].x, this.points[i * 4].y);
            for (let j = 1; j < 4; j++) {
                this.ctx.lineTo(this.points[i * 4 + j].x, this.points[i * 4 + j].y);
            }
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(this.points[i].x, this.points[i].y);
            for (let j = 1; j < 4; j++) {
                this.ctx.lineTo(this.points[j * 4 + i].x, this.points[j * 4 + i].y);
            }
            this.ctx.stroke();
        }

        // Draw Markers
        this.ctx.lineWidth = 10;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        this.cells.forEach((cell, i) => {
            if (!cell) return;
            const row = Math.floor(i / 3);
            const col = i % 3;
            
            const p1 = this.points[row * 4 + col];
            const p2 = this.points[row * 4 + col + 1];
            const p3 = this.points[(row + 1) * 4 + col];
            const p4 = this.points[(row + 1) * 4 + col + 1];
            
            const cx = (p1.x + p2.x + p3.x + p4.x) / 4;
            const cy = (p1.y + p2.y + p3.y + p4.y) / 4;
            
            this.ctx.strokeStyle = cell === 'X' ? '#ec4899' : '#4f46e5';
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = this.ctx.strokeStyle;
            
            if (cell === 'X') this.drawX(cx, cy, this.spacing * 0.28);
            else this.drawO(cx, cy, this.spacing * 0.28);
            
            this.ctx.shadowBlur = 0;
        });

        // UI State
        if (this.winner) {
            this.ctx.fillStyle = isDark ? 'white' : '#0f172a';
            this.ctx.font = '900 5rem JetBrains Mono';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.winner === 'DRAW' ? 'DRAW' : `${this.winner} WINS`, this.canvas.width / 2, this.canvas.height * 0.15);
            this.ctx.font = '700 1rem JetBrains Mono';
            this.ctx.fillText('CLICK TO RESET ARENA', this.canvas.width / 2, this.canvas.height * 0.2);
        }

        if (this.screenShake > 0) this.ctx.restore();

        // Chromatic Aberration
        if (this.mouse.vx > 15 || this.mouse.vy > 15) {
            this.ctx.globalCompositeOperation = 'screen';
            this.ctx.fillStyle = 'rgba(236, 72, 153, 0.1)'; // Pink
            this.ctx.fillRect(4, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = 'rgba(79, 70, 229, 0.1)'; // Indigo
            this.ctx.fillRect(-4, 0, this.canvas.width, this.canvas.height);
            this.ctx.globalCompositeOperation = 'source-over';
        }

        requestAnimationFrame((t) => this.loop(t));
    }
}

new Engine();
