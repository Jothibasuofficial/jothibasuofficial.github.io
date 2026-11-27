// ===== PORTFOLIO DATA =====
var PROJECTS = [
  {
    id: 'smart-audit',
    name: 'Smart Audit',
    icon: '📊',
    color: '#007AFF',
    kind: 'SaaS',
    year: '2023',
    category: 'Fintech SaaS Architecture',
    stack: 'React / Node.js',
    image: '../../2019/img/projects/smart-audit/demo.jpg',
    github: 'https://github.com/jothibasu-smartaudit/jothibasu-smartaudit/blob/main/README.md',
    desc: 'World\'s smartest cloud-based audit workflow software built for SME audit practices. Automates lead-schedules and financial reports.',
    metrics: '500+ clients · 40% audit time reduction · 99.9% uptime',
    featured: true
  },
  {
    id: 'glukoin-mobile',
    name: 'Glukoin Mobile App',
    icon: '📱',
    color: '#32D74B',
    kind: 'Mobile',
    year: '2021',
    category: 'Health Data Visualization',
    stack: 'React Native',
    image: '../../2019/img/projects/glukoin-mobile-app/demo.jpg',
    liveUrl: 'https://play.google.com/store/apps/details?id=com.strakin.glukoin',
    desc: 'Organize lab reports and track health metrics visually. Intuitive risk indications and glucose level tracking for diabetic patients.',
    metrics: '50K+ users · iOS & Android · HIPAA compliant',
    featured: false
  },
  {
    id: '121event',
    name: '121Event',
    icon: '🎪',
    color: '#FF9F0A',
    kind: 'Mobile',
    year: '2020',
    category: 'Enterprise Automation',
    stack: 'React Native',
    image: '../../2019/img/projects/121Event/demo.jpg',
    desc: 'End-to-end conference booking solution with QR validation. Real-time attendance reports and ticket status monitoring.',
    metrics: '200+ events · 10K+ connections made',
    featured: false
  },
  {
    id: 'edi-portal',
    name: 'EDI Portal',
    icon: '🔗',
    color: '#5856D6',
    kind: 'SaaS',
    year: '2022',
    category: 'API Management',
    stack: 'Node.js / PostgreSQL',
    image: '../../2019/img/projects/edi/demo.jpg',
    desc: 'Subscription infrastructure for financial data products. Features API usage stats and high-tier administrative controls.',
    metrics: '1M+ documents/month · 99.95% SLA',
    featured: false
  },
  {
    id: 'glukoin-web',
    name: 'GLUKOIN® Web',
    icon: '🧬',
    color: '#FF2D55',
    kind: 'SaaS',
    year: '2021',
    category: 'Health SaaS Ecosystem',
    stack: 'React / Node.js',
    image: '../../2019/img/projects/glukoin/demo.jpg',
    liveUrl: 'https://glukoin.com',
    desc: 'Comprehensive patient portal with community support, visual reporting engines, and encrypted medical record management.',
    metrics: 'Multi-country · 15+ hospital integrations',
    featured: false
  },
  {
    id: 'glukoin-lims',
    name: 'Glukoin LIMS',
    icon: '🔬',
    color: '#34C759',
    kind: 'SaaS',
    year: '2020',
    category: 'Operational Systems',
    stack: 'Node.js / MongoDB',
    image: '../../2019/img/projects/glims/demo.jpg',
    liveUrl: 'https://glukoin.com/#/lims',
    desc: 'Smart Laboratory Information Management System featuring role-based access, dynamic billing, and revenue analytics.',
    metrics: '30+ labs · 500K+ samples tracked',
    featured: false
  },
  {
    id: 'strakin',
    name: 'Strakin.com',
    icon: '🚀',
    color: '#FF9F0A',
    kind: 'SaaS',
    year: '2024',
    category: 'Corporate Identity',
    stack: 'React / Cloud / Microservices',
    image: '../../2019/img/projects/strakin/home.png',
    liveUrl: 'https://strakin.com',
    desc: 'Flagship corporate ecosystem designed and developed for Strakin Technologies, focusing on brand narrative and service reach.',
    metrics: 'Global scale · 12 microservices · 3 regions',
  },
  {
    id: 'js-visualizer',
    name: 'JS Visualizer Pro',
    icon: '⚙️',
    color: '#FFD60A',
    kind: 'Labs',
    year: '2024',
    category: 'Developer Tools',
    stack: 'React / Canvas API',
    desc: 'Real-time JavaScript event loop, call stack, microtask queue, and heap allocation visualizer for learning and debugging.',
    metrics: 'Open source · 2K+ GitHub stars',
    featured: false
  },
  {
    id: 'devops-sim',
    name: 'DevOps Load Sim',
    icon: '☁️',
    color: '#64D2FF',
    kind: 'Labs',
    year: '2023',
    category: 'Cloud Infrastructure',
    stack: 'Cloud / Docker / Go',
    desc: 'Enterprise load simulation framework for CI/CD pipeline stress testing, infrastructure capacity planning, and SLA validation.',
    metrics: 'Supports 10K RPS · Multi-cloud',
    featured: false
  },
  {
    id: 'osi-explorer',
    name: 'OSI Model Explorer',
    icon: '🌐',
    color: '#BF5AF2',
    kind: 'Labs',
    year: '2023',
    category: 'Network Education',
    stack: 'Vanilla JS / Canvas',
    desc: 'Interactive OSI network layer explorer with animated packet flow, protocol breakdown, and real-world use-case examples.',
    metrics: 'Educational tool · 5K+ monthly users',
    featured: false
  },
  {
    id: 'transformer-attn',
    name: 'Transformer Attn Map',
    icon: '🤖',
    color: '#FF9500',
    kind: 'Labs',
    year: '2024',
    category: 'AI Interpretability',
    stack: 'React / Python / ML',
    desc: 'Transformer self-attention map visualization tool for neural network interpretability research with BERT/GPT model support.',
    metrics: 'Research tool · 3 paper citations',
    featured: false
  },
  {
    id: 'mongo-architect',
    name: 'MongoQuery Architect',
    icon: '🍃',
    color: '#34C759',
    kind: 'Labs',
    year: '2024',
    category: 'Database Visualization',
    stack: 'D3.js / MongoDB',
    desc: 'A D3.js powered execution-plan mapper that visualizes Explain Plan tree structures to catch slow collection sweeps and indexing gaps.',
    metrics: 'Interactive · D3.js',
    featured: false
  },
  {
    id: 'stack-vs-heap',
    name: 'Stack vs Heap Arena',
    icon: '🧊',
    color: '#FF2D55',
    kind: 'Labs',
    year: '2024',
    category: 'Memory Visualization',
    stack: 'Vanilla JS / Canvas',
    desc: 'Visual baseline memory tracker showing how fixed values sit in the fast stack while complex objects get reference pointers in the heap.',
    metrics: 'Interactive · Live Memory',
    featured: false
  },
  {
    id: 'earth-axis',
    name: 'Earth Axis Explorer',
    icon: '🌍',
    color: '#007AFF',
    kind: 'Labs',
    year: '2024',
    category: '3D Simulation',
    stack: 'Three.js / WebGL',
    desc: 'High-fidelity 3D planetary simulation mapping Geographic vs. Magnetic poles, axial tilt, and magnetic drift.',
    metrics: '3D WebGL · Real-time',
    featured: false
  },
  {
    id: 'mern-lifecycle',
    name: 'MERN Lifecycle Map',
    icon: '🔄',
    color: '#FF9F0A',
    kind: 'Labs',
    year: '2024',
    category: 'Architecture Map',
    stack: 'MongoDB / Express / React / Node',
    desc: 'Illustrative lifecycle track showing how data flows from React state modifications through Express APIs to MongoDB document hooks.',
    metrics: 'Full-Stack · Interactive',
    featured: false
  }
];

var SKILLS = [
  ['React / Next.js', 'Node.js', 'TypeScript', 'Python'],
  ['React Native', 'GraphQL', 'AWS / GCP', 'Docker / K8s'],
  ['PostgreSQL', 'MongoDB', 'Redis', 'Terraform']
];

var EXPERIENCE = [
  {
    role: 'Chief Technology Officer',
    company: 'Smart Audit Pvt Ltd',
    period: 'Jul 2020 – Present',
    desc: 'Setting technology vision, R&D goals, deployment timelines, and executive technical decisions while mentoring the engineering team and ensuring regulatory compliance.'
  },
  {
    role: 'Full Stack Engineer',
    company: 'Smart Audit Pvt Ltd',
    period: 'Sep 2019 – Jul 2020',
    desc: 'Executed full SDLC to build high-quality, testable software, integrating components, troubleshooting systems, and shipping new features.'
  },
  {
    role: 'Full Stack Engineer | Founding Engineer',
    company: 'Strakin Technologies Pvt Ltd',
    period: 'Jun 2018 – Aug 2019',
    desc: 'Engaged in all phases of SDLC from gathering business requirements and designing system models to writing optimized, documented source code.'
  }
];
