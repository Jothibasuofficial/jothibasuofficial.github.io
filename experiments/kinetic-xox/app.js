class AudioEngine {
    constructor() {
        this.ctx = null;
        this.isInitialized = false;
        this.masterGain = null;
        this.logEl = null;
        this.panelEl = null;

        this.currentTrackIndex = 0;
        this.speedMultiplier = 1.0;
        this.nextPhraseTimeoutId = null;
        this.nextPhraseStartTime = 0;
        this.baseTempo = 1.0;
        this.tempoMultiplier = 1.0;

        this.noteTimeouts = [];

        // Expose current instantiation explicitly to the top-level global window context
        window.audioEngineInstance = this;
    }

    init() {
        if (this.isInitialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();

        this.masterGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.logEl = document.getElementById('synthesis-log');
        this.panelEl = document.getElementById('synthesis-panel');
        if (this.panelEl) this.panelEl.classList.remove('opacity-0');

        this.startRevengeSequence();

        this.isInitialized = true;
        document.getElementById('audio-status').innerText = 'AUDIO_SYNC: ONLINE';
    }

    // Global Event Handlers that bypass DOM listener blocking entirely
    handleTrackChange(val) {
        this.currentTrackIndex = parseInt(val, 10);
        this.resetSequencerClock();
    }

    handleSpeedChange(val) {
        this.speedMultiplier = parseFloat(val);
        this.tempoMultiplier = this.speedMultiplier;

        const speedValDisplay = document.getElementById('ui-speed-val');
        if (speedValDisplay) {
            speedValDisplay.innerText = `${this.speedMultiplier.toFixed(1)}x`;
        }

        this.resetSequencerClock();
    }

    resetSequencerClock() {
        if (this.nextPhraseTimeoutId) {
            clearTimeout(this.nextPhraseTimeoutId);
            this.nextPhraseTimeoutId = null;
        }

        this.noteTimeouts.forEach(clearTimeout);
        this.noteTimeouts.length = 0;

        if (this.ctx) {
            this.nextPhraseStartTime = this.ctx.currentTime + 0.05;
            this.executeSequenceLoop(this.nextPhraseStartTime);
        }
    }

    updateUILog(message, mode = 'default') {
        const modeIndicator = document.getElementById('ui-current-mode');
        const laserBeam = document.getElementById('ui-laser-beam');
        if (!modeIndicator || !laserBeam) return;

        const wave = document.getElementById('ui-laser-beam');
        if (wave) {
            const dur = 1.6 / this.speedMultiplier;
            wave.querySelectorAll?.('animate');

            const anim = wave.querySelector('animate');
            if (anim) anim.setAttribute('dur', `${dur}s`);
        }

        if (mode === 'hover') {
            modeIndicator.innerText = "COMPILER: FX_HOVER";
            modeIndicator.className = "text-[9px] text-pink-400 font-bold";
            laserBeam.setAttribute('stroke-width', '3');
            this.injectFloatingSwara("X", "bg-pink-500/20 text-pink-400 border-pink-400/40");
        } else if (mode === 'impact') {
            modeIndicator.innerText = "COMPILER: FX_IMPACT";
            modeIndicator.className = "text-[9px] text-emerald-400 font-bold";
            laserBeam.setAttribute('stroke-width', '5');
            this.injectFloatingSwara("SA", "bg-emerald-500/30 text-emerald-300 border-emerald-400/50 scale-125 font-black");
            if (this.panelEl) {
                this.panelEl.style.borderColor = 'rgb(16, 185, 129)';
                setTimeout(() => this.panelEl.style.borderColor = 'rgba(99, 102, 241, 0.3)', 150);
            }
        } else {
            modeIndicator.innerText = "COMPILER: STEADY_BGM";
            modeIndicator.className = "text-[9px] text-indigo-400 font-bold";
            laserBeam.setAttribute('stroke-width', '1.5');
        }
    }

    injectFloatingSwara(swaraText, classStyles) {
        const swaraStream = document.getElementById('ui-swara-stream');
        if (!swaraStream) return;

        const swaraEl = document.createElement('div');
        swaraEl.className = `px-2 py-0.5 rounded text-[9px] font-mono border backdrop-blur-[2px] transform transition-all duration-1000 absolute right-0 opacity-100 translate-x-10 ${classStyles}`;
        swaraEl.innerText = swaraText;
        swaraEl.style.top = `${Math.floor(Math.random() * 60) + 15}%`;
        swaraStream.appendChild(swaraEl);

        setTimeout(() => {
            swaraEl.style.transform = 'translateX(-320px)';
            swaraEl.style.opacity = '0';
        }, 50);

        setTimeout(() => swaraEl.remove(), 1050);
    }

    startRevengeSequence() {
        this.phraseIndex = 0;
        if (this.ctx) {
            this.nextPhraseStartTime = this.ctx.currentTime + 0.1;
            this.executeSequenceLoop(this.nextPhraseStartTime);
        }
    }

    executeSequenceLoop(startTime) {
        const F = {
            A3: 220.00, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, AS4: 466.16,
            B4: 493.88, C5: 523.25, CS5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, FS5: 739.99, G5: 783.99, GS5: 830.61, A5: 880.00,
            B5: 987.77, C6: 1046.50, D6: 1174.66, E6: 1318.51
        };

        const playlistBlueprint = [
            // TRACK 0: Raga of Revenge
            [
                { swaras: ["PA", "DHA", "NI", "GA", "RE", "SA", "RE", "NI", "SA"], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.C5, F.D5], speed: 0.26 },
                { swaras: ["PA", "DHA", "NI", "GA", "RE", "SA", "RE", "SA", "RE"], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.D5, F.E5], speed: 0.26 },
                { swaras: ["MA", "MA", "MA", "RE", "RE", "SA"], notes: [F.G5, F.G5, F.G5, F.E5, F.E5, F.D5], speed: 0.22 },
                { swaras: ["NI", "GA", "RE", "SA", "NI", "DHA", "PA"], notes: [F.C5, F.F5, F.E5, F.D5, F.C5, F.AS4, F.A4], speed: 0.28 }
            ],

            // TRACK 1: Hero Whistle
            [
                { swaras: ["SA", "GA", "PA", "SA↑", "PA", "GA", "SA"], notes: [F.C5, F.E5, F.G5, F.C6, F.G5, F.E5, F.C5], speed: 0.22 },
                { swaras: ["GA", "PA", "DHA", "PA", "GA", "RE"], notes: [F.E5, F.G5, F.A5, F.G5, F.E5, F.D5], speed: 0.22 },
                { swaras: ["SA", "RE", "GA", "PA", "DHA", "PA"], notes: [F.C5, F.D5, F.E5, F.G5, F.A5, F.G5], speed: 0.22 },
                { swaras: ["PA", "GA", "RE", "SA"], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 }
            ],

            // TRACK 2: Arena Anthem
            [
                { swaras: ["SA", "SA", "PA", "PA", "DHA", "PA", "GA"], notes: [F.C5, F.C5, F.G5, F.G5, F.A5, F.G5, F.E5], speed: 0.23 },
                { swaras: ["GA", "GA", "PA", "DHA", "SA↑", "DHA", "PA"], notes: [F.E5, F.E5, F.G5, F.A5, F.C6, F.A5, F.G5], speed: 0.23 },
                { swaras: ["SA↑", "DHA", "PA", "GA", "PA", "DHA"], notes: [F.C6, F.A5, F.G5, F.E5, F.G5, F.A5], speed: 0.23 },
                { swaras: ["PA", "GA", "RE", "SA"], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 }
            ],

            // TRACK 3: Dark Pulse
            [
                { swaras: ["SA", "---", "SA", "---", "PA", "---", "GA"], notes: [F.C4, F.C4, F.G4, F.E4, F.D4, F.C4, F.B4], speed: 0.35 },
                { swaras: ["RE", "GA", "RE", "SA"], notes: [F.D5, F.E5, F.D5, F.C5], speed: 0.28 },
                { swaras: ["PA", "GA", "RE", "SA"], notes: [F.G4, F.E4, F.D4, F.C4], speed: 0.30 },
                { swaras: ["SA", "PA", "SA"], notes: [F.C4, F.G4, F.C4], speed: 0.40 }
            ]
        ];

        const currentActiveTrack = playlistBlueprint[this.currentTrackIndex];

        if (this.phraseIndex >= currentActiveTrack.length) {
            this.phraseIndex = 0;
        }

        const currentPhrase = currentActiveTrack[this.phraseIndex];
        const activeNotes = currentPhrase.notes;
        const activeSwaras = currentPhrase.swaras;

        const tempo = this.tempoMultiplier;

        const noteDuration = currentPhrase.speed * tempo;
        const phraseLengthTime = activeNotes.length * noteDuration;

        this.updateUILog(null, 'default');

        activeNotes.forEach((freq, idx) => {
            const noteTime = startTime + (idx * noteDuration);
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            if (this.currentTrackIndex === 0) {
                osc.type = 'sine';
                filter.frequency.setValueAtTime(1200, noteTime);
            }

            if (this.currentTrackIndex === 1) {
                osc.type = 'sine'; // whistle feel
                filter.frequency.setValueAtTime(3500, noteTime);
                filter.Q.value = 10;
            }

            if (this.currentTrackIndex === 2) {
                osc.type = 'sawtooth'; // anthem power
                filter.frequency.setValueAtTime(900, noteTime);
                filter.Q.value = 6;
            }

            if (this.currentTrackIndex === 3) {
                osc.type = 'triangle'; // dark pulse
                filter.frequency.setValueAtTime(600, noteTime);
                filter.Q.value = 8;
            }

            osc.frequency.setValueAtTime(freq, noteTime);
            filter.type = 'lowpass';

            gain.gain.setValueAtTime(0, noteTime);
            gain.gain.linearRampToValueAtTime(0.04, noteTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + (noteDuration * 0.9));

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);

            osc.start(noteTime);
            osc.stop(noteTime + noteDuration + 0.1);

            const delayMs = (noteTime - this.ctx.currentTime) * 1000;
            if (delayMs >= 0) {
                const timeoutId = setTimeout(() => {
                    let dynamicBorderColor = "bg-indigo-500/10 text-indigo-300 border-indigo-500/30";

                    if (this.currentTrackIndex === 1)
                        dynamicBorderColor = "bg-pink-500/10 text-pink-300 border-pink-500/30";

                    if (this.currentTrackIndex === 2)
                        dynamicBorderColor = "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";

                    this.injectFloatingSwara(activeSwaras[idx], dynamicBorderColor);
                }, delayMs);

                this.noteTimeouts.push(timeoutId);
            }
        });

        const droneNotes = [activeNotes[0] / 2, activeNotes[activeNotes.length - 1] / 2];
        droneNotes.forEach((freq) => {
            if (isNaN(freq)) return;
            const padOsc = this.ctx.createOscillator();
            const padGain = this.ctx.createGain();
            const padFilter = this.ctx.createBiquadFilter();

            padOsc.type = 'sine';
            padOsc.frequency.setValueAtTime(freq, startTime);
            padFilter.type = 'lowpass';
            padFilter.frequency.setValueAtTime(150, startTime);

            padGain.gain.setValueAtTime(0, startTime);
            padGain.gain.linearRampToValueAtTime(0.02, startTime + 0.4);
            padGain.gain.setValueAtTime(0.02, startTime + phraseLengthTime - 0.2);
            padGain.gain.linearRampToValueAtTime(0, startTime + phraseLengthTime + 0.05);

            padOsc.connect(padFilter);
            padFilter.connect(padGain);
            padGain.connect(this.masterGain); // FIXED: Correct node target assigned

            padOsc.start(startTime);
            padOsc.stop(startTime + phraseLengthTime + 0.1);
        });

        this.phraseIndex++;
        this.nextPhraseStartTime = startTime + phraseLengthTime;

        const delay = Math.max(0, (phraseLengthTime / this.speedMultiplier) * 1000 - 50);

        this.nextPhraseTimeoutId = setTimeout(() => {
            if (this.ctx && this.ctx.state !== 'suspended') {
                this.executeSequenceLoop(this.nextPhraseStartTime);
            }
        }, delay);
    }

    triggerHover(velocity) {
        if (!this.isInitialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const baseFreq = 700 + (velocity * 0.6);
        osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, this.ctx.currentTime + 0.14);
        gain.gain.setValueAtTime(0.012, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.14);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.14);
        this.updateUILog(null, 'hover');
    }

    triggerImpact() {
        if (!this.isInitialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(146.83, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.45);
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.45);
        this.updateUILog(null, 'impact');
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
        this.lastHoverSound = 0;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY - 64;
            this.mouse.vx = this.mouse.x - this.mouse.px;
            this.mouse.vy = this.mouse.y - this.mouse.py;
            this.mouse.px = this.mouse.x;
            this.mouse.py = this.mouse.y;

            const velocity = Math.sqrt(this.mouse.vx ** 2 + this.mouse.vy ** 2);

            if (
                velocity > 8 &&
                performance.now() - this.lastHoverSound > 50
            ) {
                this.lastHoverSound = performance.now();
                this.audio.triggerHover(velocity);
            }
        });

        this.canvas.addEventListener('mousedown', () => this.handleClick());

        document.getElementById('interaction-gate').addEventListener('click', (e) => {
            e.stopPropagation();
            this.audio.init();
            document.getElementById('interaction-gate').classList.add('hidden');
        });

        this.createGrid();
        document.addEventListener('visibilitychange', async () => {
            if (
                document.visibilityState === 'visible' &&
                this.ctx &&
                this.ctx.state === 'suspended'
            ) {
                await this.ctx.resume();
            }
        });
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

                    if (!this.winner) {
                        this.turn = this.turn === 'X' ? 'O' : 'X';
                    }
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
        this.mouse.vx *= 0.92;
        this.mouse.vy *= 0.92;

        const isDark = document.documentElement.classList.contains('dark');
        this.ctx.fillStyle = isDark
            ? 'rgba(5, 5, 5, 0.15)'
            : 'rgba(248, 250, 252, 0.15)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const shaking = this.screenShake > 0;

        if (shaking) {
            this.ctx.save();

            const shakeX = (Math.random() - 0.5) * this.screenShake;
            const shakeY = (Math.random() - 0.5) * this.screenShake;

            this.ctx.translate(shakeX, shakeY);

            this.screenShake *= 0.9;
        }

        // Physics Updates
        this.points.forEach(p => p.update(this.mouse));

        // Draw Matrix Layout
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

        // Active Player Markers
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

        // Endgame UI Elements
        if (this.winner) {
            this.ctx.fillStyle = isDark ? 'white' : '#0f172a';
            this.ctx.font = '900 5rem JetBrains Mono';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.winner === 'DRAW' ? 'DRAW' : `${this.winner} WINS`, this.canvas.width / 2, this.canvas.height * 0.15);
            this.ctx.font = '700 1rem JetBrains Mono';
            this.ctx.fillText('CLICK TO RESET ARENA', this.canvas.width / 2, this.canvas.height * 0.2);
        }

        if (shaking)
            this.ctx.restore();

        // Screen Chromatic Aberration Artifacting
        if (this.mouse.vx > 15 || this.mouse.vy > 15) {
            this.ctx.globalCompositeOperation = 'screen';
            this.ctx.fillStyle = 'rgba(236, 72, 153, 0.1)';
            this.ctx.fillRect(4, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = 'rgba(79, 70, 229, 0.1)';
            this.ctx.fillRect(-4, 0, this.canvas.width, this.canvas.height);
            this.ctx.globalCompositeOperation = 'source-over';
        }

        requestAnimationFrame((t) => this.loop(t));
    }
}

// Fire Canvas App Engine
new Engine();