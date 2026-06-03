const layers = [
    { num: 7, name: "Application", label: "HTTPS / DNS", color: "#6366f1" },
    { num: 6, name: "Presentation", label: "SSL / TLS 1.3", color: "#8b5cf6" },
    { num: 5, name: "Session", label: "TCP SOCKET", color: "#a855f7" },
    { num: 4, name: "Transport", label: "TCP / UDP", color: "#d946ef" },
    { num: 3, name: "Network", label: "IPv4 / IPv6", color: "#ec4899" },
    { num: 2, name: "Data Link", label: "ETHERNET / MAC", color: "#f43f5e" },
    { num: 1, name: "Physical", label: "FIBER / BITS", color: "#f59e0b" }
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

// Initialize Dashboard Panel Layout Indicators
stackContainer.innerHTML = '';
layers.forEach(layer => {
    const el = document.createElement('div');
    el.className = `p-3 rounded-xl border border-slate-800 bg-slate-900/50 opacity-20 transition-all flex items-center gap-3 osi-stack-item`;
    el.id = `layer-${layer.num}`;
    el.innerHTML = `
        <div class="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-black" style="background: ${layer.color}">L${layer.num}</div>
        <div class="flex-1">
            <div class="text-[9px] font-black text-slate-500 uppercase">${layer.name}</div>
            <div class="text-[10px] font-bold text-slate-300">${layer.label}</div>
        </div>
    `;
    stackContainer.appendChild(el);
});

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
        onStart: () => updateConsole("HTTP_INIT", "CONNECTING", "Browser parsing domain and launching payload packaging pipeline.", "#6366f1")
    });
    masterTl.to(urlBar, { backgroundColor: "rgba(16, 185, 129, 0.15)", duration: 0.2, yoyo: true, repeat: 1 });
    masterTl.to("#initial-view", { opacity: 0, duration: 0.2 });
    masterTl.to("#browser-loader", { opacity: 1, duration: 0.2 });

    // Anchor packet spawning point
    gsap.set(packet, { opacity: 0, x: hostARect.left - stageRect.left + 140, y: hostARect.top - stageRect.top + 120 });
    masterTl.to(packet, { opacity: 1, duration: 0.3 });

    // 2. ENCAPSULATION FACTORY MECHANICS
    masterTl.to(packet, { x: stageRect.width * 0.32, y: stageRect.height * 0.42, duration: 0.8, ease: "power2.inOut" });
    masterTl.to("#zone-1-active", { opacity: 1, duration: 0.3 });

    // --- LAYER 7 ---
    masterTl.add(() => syncSidebarState(7, "#6366f1", "Injecting application Layer headers. Payload labeled as Data."));
    masterTl.to("#mfg-l7", { opacity: 1, scale: 1, y: -5, duration: 0.4, ease: "back.out(1.7)" });
    masterTl.to(packetTag, { textContent: "DATA", backgroundColor: "#6366f1", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 6 ---
    masterTl.add(() => syncSidebarState(6, "#8b5cf6", "Formatting syntax structures. Clamping cryptographic security shields."));
    masterTl.to(["#mfg-l6-top", "#mfg-l6-bottom"], { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" });
    masterTl.to("#mfg-l6-lock", { opacity: 1, scale: 1, duration: 0.3, ease: "elastic.out(1, 0.5)" });
    masterTl.to(packetTag, { backgroundColor: "#8b5cf6", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 5 ---
    masterTl.add(() => syncSidebarState(5, "#a855f7", "Opening dedicated transmission socket channel tokens."));
    masterTl.to("#mfg-l5", { opacity: 1, scale: 1, borderStyle: "solid", borderColor: "#a855f7", duration: 0.4 });
    masterTl.to("#mfg-l5", { rotation: 180, duration: 0.5, ease: "power1.out" }, "-=0.2");
    masterTl.to(packetTag, { backgroundColor: "#a855f7", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 4 (Fixing Small Box Size Issues) ---
    masterTl.add(() => syncSidebarState(4, "#d946ef", "Chop parsing payload units down into segmented TCP arrays."));
    masterTl.to("#mfg-l4-container", { scale: 1.4, gap: 14, duration: 0.4, ease: "back.out(1.5)" }); // Increases visual presence
    masterTl.to("#seg-left", { x: -6, duration: 0.2 });
    masterTl.to("#seg-right", { x: 6, duration: 0.2 }, "-=0.2");
    masterTl.to(packetTag, { textContent: "SEGMENT", backgroundColor: "#d946ef", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 3 ---
    masterTl.add(() => syncSidebarState(3, "#ec4899", "Stamping source and destination routing path IPs onto segment core."));
    masterTl.to("#mfg-l3", { opacity: 1, scale: 1.1, duration: 0.3, ease: "back.out(1.2)" });
    masterTl.to(packetTag, { textContent: "PACKET", backgroundColor: "#ec4899", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 2 ---
    masterTl.add(() => syncSidebarState(2, "#f43f5e", "Locking industrial hardware MAC addresses frame boundary components."));
    masterTl.to("#mfg-l2", { opacity: 1, scale: 1.1, rotation: 90, duration: 0.4, ease: "power2.out" });
    masterTl.to(packetTag, { textContent: "FRAME", backgroundColor: "#f43f5e", duration: 0.2 });
    masterTl.to({}, { duration: 0.5 });

    // --- LAYER 1 ---
    masterTl.add(() => syncSidebarState(1, "#f59e0b", "De-materializing frame matrices down to pure fiber optic bitstreams."));
    masterTl.to("#mfg-l1", { opacity: 1, duration: 0.3 });
    masterTl.to(packetTag, { textContent: "BITS (0101)", backgroundColor: "#f59e0b", duration: 0.2 });
    masterTl.to("#packet-assembler-chassis", { rotation: 10, repeat: 5, yoyo: true, duration: 0.05 });
    masterTl.to({}, { duration: 0.4 });

    // 3. FIBER PIPELINE TRANSIT
    masterTl.to("#zone-1-active", { opacity: 0, duration: 0.2 });
    masterTl.to(packet, { 
        x: stageRect.width * 0.45, 
        y: stageRect.height * 0.83, 
        scale: 0.5, // Increased from 0.4 to prevent it from vanishing visually
        duration: 0.6, 
        ease: "power2.in" 
    });
    
    masterTl.add(() => {
        updateConsole("BACKBONE_TRANSIT", "STREAMING", "Data flying through high-velocity underwater fiber lines.", "#f59e0b");
        for(let j=0; j<25; j++) {
            const p = document.createElement('div');
            p.className = 'laser-pulse';
            p.style.top = `${Math.random() * 36}px`;
            pulsesContainer.appendChild(p);
            gsap.to(p, { left: '100%', duration: 0.35, delay: j * 0.03, ease: "none", onComplete: () => p.remove() });
        }
    });

    masterTl.to(packet, { x: stageRect.width * 0.74, duration: 1.2, ease: "slow(0.5, 0.8, false)" });

    // 4. DECAPSULATION AT DESTINATION SERVER
    masterTl.to(packet, { y: stageRect.height * 0.42, x: stageRect.width * 0.52, scale: 1, duration: 0.6, ease: "power2.out" });
    masterTl.to(hostBGlow, { opacity: 1, duration: 0.2 });
    masterTl.to("#zone-2-active", { opacity: 1, duration: 0.4 });

    masterTl.add(() => syncDecapState(1, "Parsing raw bitstream sequences back into clean frame containers."));
    masterTl.to("#mfg-l1", { opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { textContent: "FRAME", backgroundColor: "#f43f5e", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(2, "Verifying hardware NIC paths. Ejecting framing components."));
    masterTl.to("#mfg-l2", { scale: 1.6, opacity: 0, rotation: 180, duration: 0.4 });
    masterTl.to(packetTag, { textContent: "PACKET", backgroundColor: "#ec4899", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(3, "IP Address signatures confirmed matching. Ejecting route brackets."));
    masterTl.to("#mfg-l3", { scale: 0.5, opacity: 0, duration: 0.4 });
    masterTl.to(packetTag, { textContent: "SEGMENT", backgroundColor: "#d946ef", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(4, "Reassembling segmented data offsets. Fusing engine core."));
    masterTl.to("#mfg-l4-container", { gap: 1, scale: 1.2, duration: 0.3 });
    masterTl.to("#seg-left", { x: 0, duration: 0.2 });
    masterTl.to("#seg-right", { x: 0, duration: 0.2 }, "-=0.2");
    masterTl.to(packetTag, { textContent: "DATA", backgroundColor: "#a855f7", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(5, "Validating session token socket life cycles. Shutting stabilizers."));
    masterTl.to("#mfg-l5", { scale: 0.5, opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { backgroundColor: "#8b5cf6", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(6, "Decrypting incoming SSL/TLS certificates into plaintext layouts."));
    masterTl.to("#mfg-l6-lock", { scale: 0, opacity: 0, duration: 0.2 });
    masterTl.to(["#mfg-l6-top", "#mfg-l6-bottom"], { y: (i) => i === 0 ? -40 : 40, opacity: 0, duration: 0.3 });
    masterTl.to(packetTag, { backgroundColor: "#6366f1", duration: 0.2 });
    masterTl.to({}, { duration: 0.4 });

    masterTl.add(() => syncDecapState(7, "Handing clean HTTP request string payload directly to application server."));
    masterTl.to("#mfg-l7", { y: -30, opacity: 0, duration: 0.4 });
    masterTl.to(packet, { opacity: 0, scale: 0, duration: 0.3 });

    // Server processing phase
    masterTl.to(hostBGlow, { opacity: 0, duration: 0.2 });
    masterTl.to(hostBSuccess, { opacity: 1, duration: 0.3 });
    masterTl.to("#zone-2-active", { opacity: 0, duration: 0.2 });

    // =======================================================
    // 5. FIXED DETAILED BACKWARD LATENCY RETURN JOURNEY PHASE
    // =======================================================
    masterTl.add(() => {
        updateConsole("HTTP_RESPONSE", "ROUTING BACK", "Assets located! Packaging response components for downstream injection.", "#10b981");
        
        // CRITICAL FIX: Re-initialize the layout parts to make the return core highly visible!
        resetPacketMechanics();
        
        // Convert appearance into a green glowing high-speed transit node
        packetTag.textContent = "200_OK_SOURCE";
        packetTag.style.backgroundColor = "#10b981";
        document.getElementById("payload-content").textContent = "HTML";
        gsap.set("#mfg-l1", { opacity: 0.8 }); // Wrapper bit glow active
        
        // Coordinate placement smoothly at Host B's output socket position
        gsap.set(packet, { scale: 0.6, opacity: 0, x: hostBRect.left - stageRect.left - 40, y: hostBRect.top - stageRect.top + 120 });
    });

    // Make it visible at Host B and drop it cleanly into the transport pipe
    masterTl.to(packet, { opacity: 1, duration: 0.2 });
    masterTl.to(packet, { x: stageRect.width * 0.74, y: stageRect.height * 0.83, duration: 0.4, ease: "power2.in" });
    
    // Fly back left across the conduit pipeline
    masterTl.to(packet, { x: hostARect.left - stageRect.left + 140, duration: 1.0, ease: "power1.inOut" });
    
    // Absorption fade into Host A's client engine
    masterTl.to(packet, { opacity: 0, scale: 0, duration: 0.2 });

    // 6. CLIENT WEB PORTFOLIO RENDERING
    masterTl.to("#browser-loader", { opacity: 0, duration: 0.2 });
    masterTl.to("#mini-portfolio", { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" });
    
    masterTl.add(() => {
        updateConsole("TRACE_COMPLETE", "200 OK", "HTTP/2 200 OK: Assets fully rendered via jothibasuofficial.github.io infrastructure!", "#10b981");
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
    updateConsole(`L${layerNum}_${layerName}`, "ENCAPSULATING", details, color);
}

function syncDecapState(layerNum, details) {
    document.querySelectorAll('.osi-stack-item').forEach(el => el.classList.remove('ring-1', 'ring-indigo-500', 'ring-emerald-500'));
    const item = document.getElementById(`layer-${layerNum}`);
    if (item) {
        item.style.borderColor = "#10b981";
        item.classList.add('ring-1', 'ring-emerald-500');
    }
    const layerName = layers.find(l => l.num === layerNum).name.toUpperCase();
    updateConsole(`L${layerNum}_${layerName}`, "DECAPSULATION", details, "#10b981");
}

playBtn.addEventListener('click', runCinematicTrace);