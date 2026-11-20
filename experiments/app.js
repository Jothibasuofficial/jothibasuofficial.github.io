
const experiments = [
    {
        id: 'os-portfolio',
        title: 'Dual OS Desktop Portfolio',
        description: 'An authentic dual-OS interactive desktop environment. Switch between pixel-perfect native macOS and Windows 11 shells featuring dedicated window managers, taskbar/dock mechanics, and live CLI terminals.',
        icon: 'fa-desktop',
        link: 'os-portfolio/index.html',
        btnText: 'Launch OS Desktop',
        color: 'pink',
        accentColor: 'indigo',
        isNew: true,
        isLive: true
    },
    {
        id: 'js-visualizer',
        title: 'JS-Visualizer Pro',
        description: 'An advanced runtime analyzer mapping micro/macro task event loops, call stacks, and target memory heap updates. Built to deconstruct asynchronous JavaScript logic step-by-step.',
        icon: 'fa-code-branch',
        link: 'js-visualize/index.html',
        btnText: 'Open Debugger Console',
        color: 'pink',
        accentColor: 'indigo',
        isLive: true
    },
    {
        id: 'mongo-architect',
        title: 'MongoQuery Architect',
        description: 'A D3.js powered execution-plan mapper. Visualizes the "Explain Plan" tree structures to help engineering teams instantly catch slow collection sweeps and fix database indexing gaps.',
        icon: 'fa-leaf',
        link: 'mongo-architect/index.html',
        btnText: 'Launch Plan Visualizer',
        color: 'emerald',
        accentColor: 'indigo',
        isLive: true
    },
    {
        id: 'stack-vs-heap',
        title: 'Stack vs Heap Arena',
        description: 'A visual baseline memory tracker showing how fixed values sit in the fast stack while complex objects get reference pointers inside the dynamic heap matrix.',
        icon: 'fa-cubes',
        link: 'stack-vs-heap/index.html',
        btnText: 'Launch Memory Visualizer',
        color: 'red',
        accentColor: 'indigo',
        isLive: true
    },
    {
        id: 'earth-axis',
        title: 'Earth Axis Explorer',
        description: 'A high-fidelity 3D planetary simulation mapping Geographic vs. Magnetic poles. Deconstructs axial tilt, magnetic drift, and polar phenomena based on systemic geographic data.',
        icon: 'fa-earth-americas',
        link: 'earth-axis/index.html',
        btnText: 'Launch Planet Orbit',
        color: 'blue',
        accentColor: 'indigo',
        isLive: true
    },
    {
        id: 'mern-lifecycle',
        title: 'MERN Lifecycle Map',
        description: 'An illustrative lifecycle track showing how data flows from React state modifications, down through Express APIs, to final MongoDB document hooks.',
        icon: 'fa-arrows-spin',
        link: 'mern-lifecycle-map/index.html',
        btnText: 'Launch Lifecycle Map',
        color: 'orange',
        accentColor: 'rose',
        isLive: true
    },
    {
        id: 'osi-model',
        title: 'OSI Model Explorer',
        description: 'An interactive protocol stack visualizer. Deconstructs data encapsulation across the 7-layer OSI model with cinematic packet flow simulations between network nodes.',
        icon: 'fa-layer-group',
        link: 'osi-model/index.html',
        btnText: 'Launch Protocol Stack',
        color: 'purple',
        accentColor: 'indigo',
        isLive: true
    },
    {
        id: 'devops-tycoon',
        title: 'DevOps Load Simulator',
        description: 'An interactive SRE playground. Simulate global traffic spikes, manage regional node capacities, and execute emergency infrastructure commands across a distributed matrix.',
        icon: 'fa-server',
        link: 'devops-tycoon/index.html',
        btnText: 'Enter Command Center',
        color: 'amber',
        accentColor: 'emerald',
        isNew: false,
        isLive: true
    },
    {
        id: 'sorting-lab',
        title: 'Sorting Algorithm Lab',
        description: 'A fundamental sandbox illustrating loop index pointers swapping value locations inside datasets during basic Bubble and Insertion sort passes.',
        icon: 'fa-chart-simple',
        isLive: false,
        status: 'Planning'
    },
    {
        id: 'dom-tree',
        title: 'DOM Tree Breakdown',
        description: 'A plain-English node inspector demonstrating how changing HTML text configurations alters nodes down the document tree mapping hierarchy.',
        icon: 'fa-sitemap',
        isLive: false,
        status: 'Planning'
    },
    {
        id: 'kinetic-xox',
        title: 'Kinetic XOX Arena',
        description: 'A high-fidelity interaction study. Features a spring-physics grid that warps under cursor magnetic fields, procedurally rendered vector markers, and a custom Web Audio synth engine.',
        icon: 'fa-xmarks-lines',
        link: 'kinetic-xox/index.html',
        btnText: 'Enter Kinetic Arena',
        color: 'teal',
        accentColor: 'pink',
        isLive: true,
        isNew: false
    }
];

const AIExperiments = [
    {
        id: 'convnet-matrix',
        title: 'ConvNet Layer Matrix',
        description: 'A hardware-accelerated WebGL playground mapping Convolutional Neural Networks. Draw a digit to watch real-time kernel filtering, max-pooling extractions, and dense layer activations.',
        icon: 'fa-brain',
        link: 'convnet-matrix/index.html',
        btnText: 'Inspect Hidden Layers',
        color: 'cyan',
        accentColor: 'indigo',
        isLive: false,
        status: 'Coming Soon'
    },
    {
        id: 'attention-sandbox',
        title: 'Transformer Attention Map',
        description: 'A granular tokenization and attention-weight visualizer. Watch input text split into tokens, map to a high-dimensional vector space, and compute self-attention vectors in real time.',
        icon: 'fa-bolt',
        link: 'attention-sandbox/index.html',
        btnText: 'Deconstruct Prompt Tokens',
        color: 'violet',
        accentColor: 'rose',
        isLive: true,
        isNew: false
    },
    {
        id: 'agentic-swarm',
        title: 'Agent Swarm Simulator',
        description: 'An interactive state-machine sandbox demonstrating multi-agent orchestration. Dispatch autonomous Critic, Coder, and Tester agents to solve concurrent debugging loops inside a visual matrix.',
        icon: 'fa-network-wired',
        link: 'agentic-swarm/index.html',
        btnText: 'Launch Agent Orchestrator',
        color: 'teal',
        accentColor: 'emerald',
        isLive: false,
        status: 'Coming Soon'
    }
];

experiments.push(...AIExperiments);

const colorMap = {
    amber: 'from-amber-500/10',
    emerald: 'from-emerald-500/5',
    pink: 'from-pink-500/5',
    indigo: 'from-indigo-500/10',
    blue: 'from-blue-500/10',
    orange: 'from-orange-500/5',
    purple: 'from-purple-500/5',
    rose: 'from-rose-500/5',
    cyan: 'from-cyan-500/10',
    violet: 'from-violet-500/5',
    teal: 'from-teal-500/5',
    red: 'from-red-500/10'
};

const iconColorMap = {
    amber: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
    emerald: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    pink: 'text-pink-500 bg-pink-500/10 border-pink-500/20',
    indigo: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    blue: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
    orange: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20',
    purple: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
    rose: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
    cyan: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    violet: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20',
    teal: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20',
    red: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20'
};

const titleHoverMap = {
    amber: 'group-hover:text-amber-500 dark:group-hover:text-amber-400',
    emerald: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    pink: 'group-hover:text-pink-600 dark:group-hover:text-pink-400',
    indigo: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
    blue: 'group-hover:text-blue-600 dark:group-hover:text-blue-400',
    orange: 'group-hover:text-orange-600 dark:group-hover:text-orange-400',
    purple: 'group-hover:text-purple-600 dark:group-hover:text-purple-400',
    rose: 'group-hover:text-rose-600 dark:group-hover:text-rose-400',
    cyan: 'group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
    violet: 'group-hover:text-violet-600 dark:group-hover:text-violet-400',
    teal: 'group-hover:text-teal-600 dark:group-hover:text-teal-400',
    red: 'group-hover:text-red-600 dark:group-hover:text-red-400'
};

const btnGradientMap = {
    amber: 'from-amber-500 via-emerald-600 to-cyan-600 hover:from-amber-400 hover:to-cyan-500',
    pink: 'from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500',
    emerald: 'from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500',
    indigo: 'from-indigo-600 to-indigo-800 hover:from-indigo-500 hover:to-indigo-700',
    blue: 'from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500',
    orange: 'from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500',
    purple: 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500',
    rose: 'from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400',
    cyan: 'from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500',
    violet: 'from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500',
    teal: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500',
    red: 'from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600'
};

function renderCards() {
    const grid = document.getElementById('matrix-grid');
    grid.innerHTML = experiments.map((exp, index) => {
        if (!exp.isLive) {
            return `
            <div class="opacity-0 transform translate-y-8 transition-all duration-700 relative rounded-2xl p-6 border flex flex-col justify-between shadow-xs select-none nonlive-wrapper" style="transition-delay: ${100 + index * 50}ms;">
              <div>
                <div class="h-12 w-12 rounded-xl flex items-center justify-center text-xl mb-6 nonlive-icon-wrapper">
                  <i class="fa-solid ${exp.icon}"></i>
                </div>
                <div class="flex items-center justify-between mb-2">
                  <h3 class="text-lg font-bold nonlive-title-text">${exp.title}</h3>
                  <span class="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md border nonlive-title-text">${exp.status}</span>
                </div>
                <p class="text-xs font-medium leading-relaxed mb-8 nonlive-desc-text">${exp.description}</p>
              </div>
              <div class="w-full inline-flex items-center justify-center space-x-2 border font-bold text-xs py-3 px-4 rounded-xl cursor-not-allowed nonlive-btn-engine">
                <i class="fa-solid fa-flask text-[10px] mr-1"></i> Concept Phase
              </div>
            </div>
          `;
        }

        return `
          <div class="brand-glow theme-card opacity-0 transform translate-y-8 transition-all duration-700 group relative rounded-2xl p-6 border flex flex-col justify-between shadow-xs hover:shadow-xl" style="transition-delay: ${100 + index * 50}ms;">
            <div class="absolute top-0 right-0 h-24 w-24 bg-gradient-to-bl ${colorMap[exp.color] || colorMap.indigo} to-transparent rounded-tr-2xl rounded-bl-full pointer-events-none"></div>
            <div>
              <div class="h-12 w-12 rounded-xl flex items-center justify-center text-xl mb-6 shadow-xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${iconColorMap[exp.color] || iconColorMap.indigo}">
                <i class="fa-solid ${exp.icon}"></i>
              </div>
              <div class="flex items-center justify-between mb-2">
                <h2 class="text-lg font-bold transition-colors theme-text-main ${titleHoverMap[exp.color] || titleHoverMap.indigo}">${exp.title}</h2>
                <div class="flex gap-1.5">
                  ${exp.isNew ? `<span class="text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/20 text-amber-600 dark:text-amber-400 animate-pulse">New</span>` : ''}
                  <span class="text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded-md border border-emerald-500/20 badge-live-engine animate-pulse">Live Now</span>
                </div>
              </div>
              <p class="theme-text-muted text-xs leading-relaxed mb-8">${exp.description}</p>
            </div>
            <a href="${exp.link}" class="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r ${btnGradientMap[exp.color] || btnGradientMap.indigo} text-white font-semibold text-xs py-3 px-4 rounded-xl shadow-md transition-all transform active:scale-[0.98] group/btn">
              <span>${exp.btnText}</span>
              <i class="fa-solid fa-arrow-right text-[10px] transition-transform duration-300 group-hover/btn:translate-x-1.5"></i>
            </a>
          </div>
        `;
    }).join('');
}

// DOM Elements for Theme Toggle managed in shared.js

document.addEventListener("DOMContentLoaded", () => {
    renderCards();
    setTimeout(() => {
        document.getElementById('hero-section').classList.remove('opacity-0', 'translate-y-4');
        const gridCards = document.getElementById('matrix-grid').children;
        Array.from(gridCards).forEach((card) => {
            card.classList.remove('opacity-0', 'translate-y-8');
        });
    }, 100);
});

/* 🌊 BRAND PROXIMITY WAVE ENGINE */
const brandContainer = document.getElementById('brand-trigger');
const brandChars = document.querySelectorAll('.brand-char');

window.addEventListener('mousemove', (e) => {
    const mouseX = e.clientX;
    const mouseY = e.clientY;

    brandChars.forEach((char, index) => {
        const charRect = char.getBoundingClientRect();
        const charCenterX = charRect.left + charRect.width / 2;
        const charCenterY = charRect.top + charRect.height / 2;
        const deltaX = mouseX - charCenterX;
        const deltaY = mouseY - charCenterY;
        const totalDistance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        if (totalDistance < 140) {
            const powerIntensity = (140 - totalDistance) / 140;
            if (index < 7) {
                char.style.color = '#ec4899';
            } else {
                char.style.color = '#6366f1';
            }
        } else {
            char.style.color = '';
        }
    });
});

brandContainer.addEventListener('mouseleave', () => {
    brandChars.forEach((char) => { char.style.color = ''; });
});