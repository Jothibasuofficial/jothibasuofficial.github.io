// ===== PORTFOLIO DATA =====
var PROJECTS = [
  {
    id: 'smart-audit',
    name: 'Smart Audit',
    icon: '📊',
    color: '#007AFF',
    kind: 'SaaS',
    stack: 'React / Node.js',
    desc: 'Enterprise audit management platform with real-time dashboards, automated compliance workflows, and role-based access control serving 500+ enterprise clients.',
    metrics: '500+ clients · 40% audit time reduction · 99.9% uptime',
    featured: false
  },
  {
    id: 'glukoin-mobile',
    name: 'Glukoin Mobile',
    icon: '📱',
    color: '#32D74B',
    kind: 'Mobile',
    stack: 'React Native',
    desc: 'Blockchain-powered healthcare token app with glucose monitoring integration, wallet management, and clinical data encryption for 50K+ patients.',
    metrics: '50K+ users · iOS & Android · HIPAA compliant',
    featured: false
  },
  {
    id: '121event',
    name: '121Event',
    icon: '🎪',
    color: '#FF9F0A',
    kind: 'Mobile',
    stack: 'React Native',
    desc: 'Event networking platform with AI-powered attendee matchmaking, live session management, and real-time engagement analytics.',
    metrics: '200+ events · 10K+ connections made',
    featured: false
  },
  {
    id: 'edi-portal',
    name: 'EDI Portal',
    icon: '🔗',
    color: '#5856D6',
    kind: 'SaaS',
    stack: 'Node.js / PostgreSQL',
    desc: 'Enterprise EDI gateway handling X12/EDIFACT document exchange at scale with automated validation, transformation pipelines, and compliance reporting.',
    metrics: '1M+ documents/month · 99.95% SLA',
    featured: false
  },
  {
    id: 'glukoin-web',
    name: 'GLUKOIN Web',
    icon: '🧬',
    color: '#FF2D55',
    kind: 'SaaS',
    stack: 'React / Node.js',
    desc: 'Full-stack healthcare ecosystem with blockchain token economics, clinical data management, and regulatory reporting dashboards.',
    metrics: 'Multi-country · 15+ hospital integrations',
    featured: false
  },
  {
    id: 'glukoin-lims',
    name: 'Glukoin LIMS',
    icon: '🔬',
    color: '#34C759',
    kind: 'SaaS',
    stack: 'Node.js / MongoDB',
    desc: 'Laboratory Information Management System for clinical sample lifecycle tracking, test result management, and regulatory reporting.',
    metrics: '30+ labs · 500K+ samples tracked',
    featured: false
  },
  {
    id: 'strakin',
    name: 'Strakin.com',
    icon: '🚀',
    color: '#FF9F0A',
    kind: 'SaaS',
    stack: 'React / Cloud / Microservices',
    desc: 'Flagship corporate digital ecosystem for Strakin Technologies — brand platform, microservices architecture, and global enterprise reach with Kubernetes-managed infrastructure.',
    metrics: 'Global scale · 12 microservices · 3 regions',
    featured: true
  },
  {
    id: 'js-visualizer',
    name: 'JS Visualizer Pro',
    icon: '⚙️',
    color: '#FFD60A',
    kind: 'Labs',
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
    stack: 'React / Python / ML',
    desc: 'Transformer self-attention map visualization tool for neural network interpretability research with BERT/GPT model support.',
    metrics: 'Research tool · 3 paper citations',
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
    role: 'Senior Frontend Engineer',
    company: 'Strakin Technologies',
    period: '2021–Present',
    desc: 'Leading frontend architecture for enterprise SaaS products. Drove 40% performance improvement via bundle optimization. Shipped 3 major product lines from zero to production.'
  },
  {
    role: 'Full-Stack Engineer',
    company: 'Glukoin Pte Ltd',
    period: '2019–2021',
    desc: 'Built healthcare blockchain ecosystem for glucose monitoring and tokenomics. Architected mobile app, LIMS, and web platform serving 50K+ users.'
  },
  {
    role: 'Software Engineer',
    company: 'Various Startups',
    period: '2016–2019',
    desc: 'Developed EDI portals, event management platforms, and SaaS tools across Node.js and React stacks.'
  }
];
