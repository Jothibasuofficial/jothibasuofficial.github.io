const layers = [
    {
        num: 7,
        name: "Application Tier",
        label: "HTTPS / DNS",
        color: "#6366f1",
        desc: "The interface for end-user processes and network services. Orchestrates high-level protocols for seamless application access.",
        examples: "HTTP, HTTPS, DNS, SMTP, FTP, SSH"
    },
    {
        num: 6,
        name: "Presentation Tier",
        label: "SSL / TLS 1.3",
        color: "#8b5cf6",
        desc: "Ensures data is formatted and encrypted correctly. Handles syntax translation and data compression.",
        examples: "SSL, TLS, JPEG, GIF, MPEG, ASCII"
    },
    {
        num: 5,
        name: "Session Tier",
        label: "TCP SOCKET",
        color: "#a855f7",
        desc: "Manages communication sessions between hosts. Establishes, maintains, and terminates logical connections.",
        examples: "NetBIOS, RPC, Sockets, SCP"
    },
    {
        num: 4,
        name: "Transport Tier",
        label: "TCP / UDP",
        color: "#d946ef",
        desc: "Provides end-to-end communication services. Handles data segmentation, flow control, and error-correction.",
        examples: "TCP, UDP, SCTP, DCCP"
    },
    {
        num: 3,
        name: "Network Tier",
        label: "IPv4 / IPv6",
        color: "#ec4899",
        desc: "Facilitates packet routing across diverse networks. Determines optimal logical paths using IP addressing.",
        examples: "IPv4, IPv6, ICMP, IPsec, IGMP"
    },
    {
        num: 2,
        name: "Data Link Tier",
        label: "ETHERNET / MAC",
        color: "#f43f5e",
        desc: "Handles node-to-node data transfer. Manages hardware MAC addressing and frame synchronization.",
        examples: "Ethernet, Switch, Bridge, PPP, L2TP"
    },
    {
        num: 1,
        name: "Physical Tier",
        label: "FIBER / BITS",
        color: "#f59e0b",
        desc: "The hardware foundation of the stack. Transmits raw bitstreams over physical mediums.",
        examples: "Fiber Optics, Hub, Repeater, Cables, Wi-Fi"
    }
];

const playBtn = document.getElementById('play-btn');
const stackContainer = document.getElementById('stack-items');
const urlBar = document.getElementById('url-bar');
const cursor = document.getElementById('cursor');
const packet = document.getElementById('packet');
const packetTag = document.getElementById('packet-tag');
const pulsesContainer = document.getElementById('pulses-container');
const statusText = document.getElementById('status-text');
const detailPane = document.getElementById('detail-pane');
const activePdu = document.getElementById('active-pdu');
const hostBGlow = document.getElementById('host-b-glow');
const hostBSuccess = document.getElementById('host-b-success');
const themeToggle = document.getElementById('theme-toggle');
const narrator = document.getElementById('narrator');

// Theme Management
themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('jb-portfolio-theme', isDark ? 'dark' : 'light');
});

// Initialize Dashboard Panel Layout Indicators
stackContainer.innerHTML = '';
layers.forEach((layer, index) => {
    // Create Layer Item
    const el = document.createElement('div');
    el.className = `p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 opacity-20 transition-all flex items-center gap-3 osi-stack-item cursor-help hover:opacity-100 group`;
    el.id = `layer-${layer.num}`;
    el.innerHTML = `
        <div class="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-black group-hover:scale-110 transition-transform" style="background: ${layer.color}">L${layer.num}</div>
        <div class="flex-1">
            <div class="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase">${layer.name}</div>
            <div class="text-[10px] font-bold text-slate-600 dark:text-slate-300">${layer.label}</div>
        </div>
    `;

    // Add Click Listener for Explanation
    el.addEventListener('click', (e) => {
        showLayerExplanation(layer, e);
    });

    stackContainer.appendChild(el);

    // Add Arrow between layers (except the last one)
    if (index < layers.length - 1) {
        const arrow = document.createElement('div');
        arrow.className = 'flex justify-center my-1 opacity-20 dashboard-arrow';
        arrow.innerHTML = `
            <svg class="w-4 h-4 text-slate-400 transition-transform duration-500 ease-in-out style="transform-origin: center;"" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
        `;
        stackContainer.appendChild(arrow);
    }
});

function flipDashboardArrows(direction = 'down') {
    const arrows = document.querySelectorAll('.dashboard-arrow svg');
    arrows.forEach(arrow => {
        if (direction === 'up') {
            arrow.style.transform = 'rotate(180deg)';
        } else {
            arrow.style.transform = 'rotate(0deg)';
        }
    });
}

function showLayerExplanation(layer, event) {
    narrator.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="flex items-center gap-3 border-b border-indigo-500/20 pb-2 mb-1">
                <div class="w-6 h-6 rounded bg-indigo-500 flex items-center justify-center text-white text-[10px] font-bold">L${layer.num}</div>
                <div class="text-indigo-500 uppercase tracking-widest text-[10px] font-black">${layer.name}</div>
            </div>
            <div class="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px] font-medium">${layer.desc}</div>
            <div class="bg-indigo-500/5 p-2 rounded border border-indigo-500/10">
                <div class="text-[9px] font-black text-indigo-500/60 uppercase mb-1">Industry Examples</div>
                <div class="text-slate-500 dark:text-slate-400 font-mono text-[9px]">${layer.examples}</div>
            </div>
        </div>
    `;

    gsap.set(narrator, {
        x: '50%',
        xPercent: -50,
        y: 20,
        left: '50%',
        right: 'auto',
        opacity: 0,
        scale: 0.95,
        maxWidth: "500px",
        width: "90%"
    });

    gsap.to(narrator, {
        opacity: 1,
        scale: 1,
        duration: 0.4,
        ease: "back.out(1.7)",
        onComplete: () => {
            gsap.to(narrator, { opacity: 0, delay: 30, duration: 0.5 });
        }
    });
}

function updateConsole(pdu, status, detail, dotColor = "#6366f1") {
    activePdu.textContent = pdu;
    statusText.textContent = status;
    detailPane.textContent = detail;
    document.getElementById('status-dot').style.backgroundColor = dotColor;
}

// Clean blueprint state reset machine
function resetPacketMechanics() {
    gsap.set("#mfg-l7", { opacity: 0, scale: 0.5, y: 0 });
    gsap.set("#mfg-l6-top", { opacity: 0, y: -30 });
    gsap.set("#mfg-l6-bottom", { opacity: 0, y: 30 });
    gsap.set("#mfg-l6-lock", { opacity: 0, scale: 0 });
    gsap.set("#mfg-l5", { opacity: 0, scale: 0.5, rotation: 0 });
    gsap.set("#mfg-l4-container", { gap: 1, scale: 1.2 }); // Kept beautifully scaled up
    gsap.set("#seg-left", { x: 0 });
    gsap.set("#seg-right", { x: 0 });
    gsap.set("#mfg-l3", { opacity: 0, scale: 1.4 });
    gsap.set("#mfg-l2", { opacity: 0, scale: 1.5, rotation: 0 });
    gsap.set("#mfg-l1", { opacity: 0 });
    gsap.set("#data-payload", { scale: 1 });
    gsap.set(packet, { scale: 1, rotation: 0 });
}

async function runCinematicTrace() {
    playBtn.disabled = true;
    playBtn.classList.add('opacity-50');

    const masterTl = gsap.timeline();
    const stageRect = document.getElementById('stage').getBoundingClientRect();
    const hostARect = document.getElementById('host-a').getBoundingClientRect();
    const hostBRect = document.getElementById('host-b').getBoundingClientRect();

    // System Layout Coordinates Resets
    gsap.set("#initial-view", { opacity: 1 });
    gsap.set("#browser-loader", { opacity: 0 });
    gsap.set("#mini-portfolio", { y: "100%", opacity: 0 });
    gsap.set(hostBGlow, { opacity: 0 });
    gsap.set(hostBSuccess, { opacity: 0 });

    resetPacketMechanics();

    document.querySelectorAll('.osi-stack-item').forEach(el => {
        el.style.opacity = "0.2";
        el.style.borderColor = "#1e293b";
        el.classList.remove('ring-1', 'ring-indigo-500', 'ring-emerald-500');
    });

    // 1. INPUT PHASE
    masterTl.to("#stage-dimmer", { opacity: 0.6, duration: 0.4 });
    masterTl.to(cursor, { opacity: 1, repeat: 3, yoyo: true, duration: 0.2 });
    masterTl.to(urlBar, {
        text: "jothibasuofficial.github.io",
        duration: 1.5,
        ease: "none",
        onStart: () => updateConsole("SERVICE_HANDSHAKE_INITIATED", "ESTABLISHING_SESSION_CONTINUITY", "Client agent resolving DNS topology and initializing multi-tier encapsulation.", "#6366f1")
    });
    masterTl.to(urlBar, { backgroundColor: "rgba(16, 185, 129, 0.15)", duration: 0.2, yoyo: true, repeat: 1 });
    masterTl.to("#initial-view", { opacity: 0, duration: 0.2 });
    masterTl.to("#browser-loader", { opacity: 1, duration: 0.2 });

    // Anchor packet spawning point
    gsap.set(packet, { opacity: 0, x: hostARect.left - stageRect.left + 140, y: hostARect.top - stageRect.top + 120 });
    masterTl.to(packet, { opacity: 1, duration: 0.3 });

    // 2. ENCAPSULATION FACTORY MECHANICS (Down the stack)
    masterTl.add(() => flipDashboardArrows('down'));
    masterTl.to(packet, { x: stageRect.width * 0.32, y: stageRect.height * 0.42, duration: 0.8, ease: "power2.inOut" });
    masterTl.to("#zone-1-active", { opacity: 1, duration: 0.3 });

    // --- LAYER 7 ---
    masterTl.add(() => syncSidebarState(7, "#6366f1", "Executing Layer 7 application-tier synthesis. Data encapsulation confirmed."));
    masterTl.to("#mfg-l7", { opacity: 1, scale: 1, y: -5, duration: 0.4, ease: "back.out(1.7)" });
    masterTl.to(packetTag, { textContent: "DATA_OBJECT", backgroundColor: "#6366f1", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 6 ---
    masterTl.add(() => syncSidebarState(6, "#8b5cf6", "Synthesizing structural data representations. Implementing end-to-end TLS encryption protocols."));
    masterTl.to(["#mfg-l6-top", "#mfg-l6-bottom"], { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" });
    masterTl.to("#mfg-l6-lock", { opacity: 1, scale: 1, duration: 0.3, ease: "elastic.out(1, 0.5)" });
    masterTl.to(packetTag, { backgroundColor: "#8b5cf6", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 5 ---
    masterTl.add(() => syncSidebarState(5, "#a855f7", "Orchestrating session lifecycle tokens and stateful socket persistence."));
    masterTl.to("#mfg-l5", { opacity: 1, scale: 1, borderStyle: "solid", borderColor: "#a855f7", duration: 0.4 });
    masterTl.to("#mfg-l5", { rotation: 180, duration: 0.5, ease: "power1.out" }, "-=0.2");
    masterTl.to(packetTag, { backgroundColor: "#a855f7", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 4 ---
    masterTl.add(() => syncSidebarState(4, "#d946ef", "Decomposing higher-level data structures into discrete transmission segments."));
    masterTl.to("#mfg-l4-container", { scale: 1.4, gap: 14, duration: 0.4, ease: "back.out(1.5)" });
    masterTl.to("#seg-left", { x: -6, duration: 0.2 });
    masterTl.to("#seg-right", { x: 6, duration: 0.2 }, "-=0.2");
    masterTl.to(packetTag, { textContent: "TCP_SEGMENT", backgroundColor: "#d946ef", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 3 ---
    masterTl.add(() => syncSidebarState(3, "#ec4899", "Assigning network-tier addressing and strategic routing coordinates."));
    masterTl.to("#mfg-l3", { opacity: 1, scale: 1.1, duration: 0.3, ease: "back.out(1.2)" });
    masterTl.to(packetTag, { textContent: "NETWORK_PACKET", backgroundColor: "#ec4899", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 2 ---
    masterTl.add(() => syncSidebarState(2, "#f43f5e", "Validating physical-tier hardware signatures and framing logic."));
    masterTl.to("#mfg-l2", { opacity: 1, scale: 1.1, rotation: 90, duration: 0.4, ease: "power2.out" });
    masterTl.to(packetTag, { textContent: "ETHERNET_FRAME", backgroundColor: "#f43f5e", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 1 ---
    masterTl.add(() => syncSidebarState(1, "#f59e0b", "Translating data frames into serialized high-frequency physical-tier signals."));
    masterTl.to("#mfg-l1", { opacity: 1, duration: 0.3 });
    masterTl.to(packetTag, { textContent: "SERIALIZED_BITS", backgroundColor: "#f59e0b", duration: 0.2 });
    masterTl.to("#packet-assembler-chassis", { rotation: 10, repeat: 5, yoyo: true, duration: 0.05 });
    masterTl.to({}, { duration: 0.4 });

    // 3. FIBER PIPELINE TRANSIT
    masterTl.to("#zone-1-active", { opacity: 0, duration: 0.2 });

    // Show Arrow: Zone 1 to Pipe
    masterTl.to("#arrow-z1-pipe", { opacity: 1, y: 10, duration: 0.3, ease: "power2.out" });

    masterTl.to(packet, {
        x: stageRect.width * 0.45,
        y: stageRect.height * 0.83,
        scale: 0.5,
        duration: 0.6,
        ease: "power2.in",
        onComplete: () => gsap.to("#arrow-z1-pipe", { opacity: 0, duration: 0.2 })
    });

    masterTl.add(() => {
    updateConsole("INFRASTRUCTURE_TRAVERSAL", "DWDM_PROPAGATION_ACTIVE", "Multiplexing payload across distinct optical wavelengths via high-bandwidth transit pipeline.", "#f59e0b");

    const wavelengths = [
        { color: "#38bdf8", frequency: "193.1THz" }, // Channel A: Cyan
        { color: "#6366f1", frequency: "193.2THz" }, // Channel B: Indigo
        { color: "#ec4899", frequency: "193.3THz" }, // Channel C: Pink
        { color: "#10b981", frequency: "193.4THz" }  // Channel D: Emerald
    ];

    const totalBursts = 8; // Number of distinct packet streams

    for (let b = 0; b < totalBursts; b++) {
        // Pick a precise ITU grid wavelength channel
        const channel = wavelengths[b % wavelengths.length];
        
        // Map to a strict physical layout lane inside the pipe core (4px to 26px)
        const pipeLaneY = 5 + ((b * 3.7) % 22); 
        
        // Stagger the transmission windows (Burst Interleaving)
        const windowTransmissionDelay = b * 0.07;
        
        // Generate a train of standard and Jumbo Frames (MTU 1500 - 9000)
        const packetTrainLength = Math.floor(Math.random() * 5) + 6; 

        for (let pIdx = 0; pIdx < packetTrainLength; pIdx++) {
            const pulse = document.createElement('div');
            pulse.className = 'laser-pulse';
            
            // Apply physical network properties
            pulse.style.setProperty('--wavelength-color', channel.color);
            pulse.style.top = `${pipeLaneY}px`;
            
            // Frame length mimics variable MTU payload sizing
            const frameSize = Math.random() > 0.7 ? 140 : 60; 
            pulse.style.width = `${frameSize}px`;
            
            // Adjust optical thickness based on signal intensity
            pulse.style.height = frameSize > 100 ? '2.5px' : '1.2px';

            pulsesContainer.appendChild(pulse);

            // Serialization Delay: High-frequency spacing within the identical channel
            const serializationDelay = windowTransmissionDelay + (pIdx * 0.022);
            
            // High velocity propagation speed through glass core
            const propagationVelocity = 0.38 + (Math.random() * 0.05);

            gsap.to(pulse, {
                left: '105%',
                duration: propagationVelocity,
                delay: serializationDelay,
                ease: "sine.in", // Natural physical acceleration profile
                onComplete: () => pulse.remove()
            });
        }
    }
});

    masterTl.to(packet, { x: stageRect.width * 0.74, duration: 1.2, ease: "slow(0.5, 0.8, false)" });

    // 4. DECAPSULATION AT DESTINATION SERVER (Up the stack)
    // Show Arrow: Pipe to Zone 2
    masterTl.to("#arrow-pipe-z2", { opacity: 1, y: -10, duration: 0.3, ease: "power2.out" });

    masterTl.to(packet, {
        y: stageRect.height * 0.42,
        x: stageRect.width * 0.52,
        scale: 1,
        duration: 0.6,
        ease: "power2.out",
        onStart: () => gsap.to("#arrow-pipe-z2", { opacity: 0, duration: 0.4, delay: 0.2 })
    });
    masterTl.to(hostBGlow, { opacity: 1, duration: 0.2 });
    masterTl.to("#zone-2-active", { opacity: 1, duration: 0.4 });

    // Flip arrows UP as data ascends destination server
    masterTl.add(() => flipDashboardArrows('up'));

    masterTl.add(() => syncDecapState(1, "Reconstituting physical signals into validated data frame structures."));
    masterTl.to("#mfg-l1", { opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { textContent: "ETHERNET_FRAME", backgroundColor: "#f43f5e", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(2, "Confirming hardware endpoint integrity and processing data-link overhead."));
    masterTl.to("#mfg-l2", { scale: 1.6, opacity: 0, rotation: 180, duration: 0.4 });
    masterTl.to(packetTag, { textContent: "NETWORK_PACKET", backgroundColor: "#ec4899", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(3, "Validating network-tier routing headers and confirming destination alignment."));
    masterTl.to("#mfg-l3", { scale: 0.5, opacity: 0, duration: 0.4 });
    masterTl.to(packetTag, { textContent: "TCP_SEGMENT", backgroundColor: "#d946ef", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(4, "Aggregating discrete segments into a unified transport stream."));
    masterTl.to("#mfg-l4-container", { gap: 1, scale: 1.2, duration: 0.3 });
    masterTl.to("#seg-left", { x: 0, duration: 0.2 });
    masterTl.to("#seg-right", { x: 0, duration: 0.2 }, "-=0.2");
    masterTl.to(packetTag, { textContent: "DATA_OBJECT", backgroundColor: "#a855f7", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(5, "Finalizing session-tier validation and closing stateful tracking mechanisms."));
    masterTl.to("#mfg-l5", { scale: 0.5, opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { backgroundColor: "#8b5cf6", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(6, "Executing cryptographic decryption algorithms to recover original data syntax."));
    masterTl.to("#mfg-l6-lock", { scale: 0, opacity: 0, duration: 0.2 });
    masterTl.to(["#mfg-l6-top", "#mfg-l6-bottom"], { y: (i) => i === 0 ? -40 : 40, opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { backgroundColor: "#6366f1", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(7, "Delivering reconstituted application-tier payload to the target service endpoint."));
    masterTl.to("#mfg-l7", { y: -30, opacity: 0, duration: 0.4 });
    masterTl.to(packet, { opacity: 0, scale: 0, duration: 0.3 });

    // Server processing phase
    masterTl.to(hostBGlow, { opacity: 0, duration: 0.2 });
    masterTl.to(hostBSuccess, { opacity: 1, duration: 0.3 });
    masterTl.to("#zone-2-active", { opacity: 0, duration: 0.2 });

    // 5. FIXED DETAILED BACKWARD LATENCY RETURN JOURNEY PHASE
    masterTl.add(() => {
        updateConsole("SERVICE_ACK_RESPONSE", "REVERSE_TRAVERSAL_PATH", "Resource discovery successful. Initiating downstream propagation of requested assets.", "#10b981");

        resetPacketMechanics();

        packetTag.textContent = "200_OK_SOURCE";
        packetTag.style.backgroundColor = "#10b981";
        gsap.set("#mfg-l1", { opacity: 0.8 });

        gsap.set(packet, { scale: 0.6, opacity: 0, x: hostBRect.left - stageRect.left - 40, y: hostBRect.top - stageRect.top + 120 });
    });

    masterTl.to(packet, { opacity: 1, duration: 0.2 });

    // Show Arrow: Zone 2 to Pipe (Return)
    masterTl.to("#arrow-z2-pipe", { opacity: 1, y: 10, duration: 0.3, ease: "power2.out" });

    masterTl.to(packet, {
        x: stageRect.width * 0.74,
        y: stageRect.height * 0.83,
        duration: 0.4,
        ease: "power2.in",
        onComplete: () => gsap.to("#arrow-z2-pipe", { opacity: 0, duration: 0.2 })
    });

    masterTl.to(packet, { x: hostARect.left - stageRect.left + 140, duration: 1.0, ease: "power1.inOut" });

    // Show Arrow: Pipe to Host A (Return)
    masterTl.to("#arrow-pipe-hosta", { opacity: 1, y: -10, duration: 0.3, ease: "power2.out" });

    masterTl.to(packet, {
        opacity: 0,
        scale: 0,
        duration: 0.2,
        onStart: () => gsap.to("#arrow-pipe-hosta", { opacity: 0, duration: 0.3, delay: 0.1 })
    });

    // 6. CLIENT WEB PORTFOLIO RENDERING
    masterTl.to("#browser-loader", { opacity: 0, duration: 0.2 });
    masterTl.to("#mini-portfolio", { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" });

    masterTl.add(() => {
        updateConsole("AUDIT_SUCCESSFUL", "200 OK", "Transmission Lifecycle Complete. 200 OK Status. Enterprise resources successfully delivered via global infrastructure.", "#10b981");
        document.querySelectorAll('.osi-stack-item').forEach(el => el.classList.remove('ring-1', 'ring-emerald-500'));
        masterTl.to("#stage-dimmer", { opacity: 0, duration: 0.6 });
        playBtn.disabled = false;
        playBtn.classList.remove('opacity-50');
    });
}

function syncSidebarState(layerNum, color, details) {
    document.querySelectorAll('.osi-stack-item').forEach(el => el.classList.remove('ring-1', 'ring-indigo-500'));
    const item = document.getElementById(`layer-${layerNum}`);
    if (item) {
        item.style.opacity = "1";
        item.style.borderColor = color;
        item.classList.add('ring-1', 'ring-indigo-500');
    }
    const layerName = layers.find(l => l.num === layerNum).name.toUpperCase();
    updateConsole(`L${layerNum}_${layerName}`, "ABSTRACTING_SERVICE_LAYERS", details, color);
}

function syncDecapState(layerNum, details) {
    document.querySelectorAll('.osi-stack-item').forEach(el => el.classList.remove('ring-1', 'ring-indigo-500', 'ring-emerald-500'));
    const item = document.getElementById(`layer-${layerNum}`);
    if (item) {
        item.style.borderColor = "#10b981";
        item.classList.add('ring-1', 'ring-emerald-500');
    }
    const layerName = layers.find(l => l.num === layerNum).name.toUpperCase();
    updateConsole(`L${layerNum}_${layerName}`, "SERVICE_RECONSTITUTION", details, "#10b981");
}

async function updateClientIP() {
    const ipElement = document.getElementById('client-ip');
    try {
        // Fetch public IP using the clean, free ipify API 
        const response = await fetch('https://api.ipify.org?format=json', { timeout: 3000 });
        if (!response.ok) throw new Error('Network response not ok');

        const data = await response.json();
        ipElement.innerText = data.ip;
    } catch (error) {
        console.warn('Failed to retrieve public IP, falling back to localhost:', error);
        // Fallback to local machine address
        ipElement.innerText = '127.0.0.1 (localhost)';
    }
}
updateClientIP();

playBtn.addEventListener('click', runCinematicTrace);