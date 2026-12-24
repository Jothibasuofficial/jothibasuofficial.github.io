// ===== PORTFOLIO DATA =====
// All content mirrors the main portfolio (../../index.html, ../../2019/*, ../../assets/js/*).
// Paths are relative to experiments/os-portfolio/index.html. ROOT points at the site root.
var ROOT = '../../';
var PERSON = {
  name: 'Jothibasu',
  role: 'Co-Founder & CTSO',
  headline: 'Co-Founder & CTSO | 2x Founder | AI Strategy • Enterprise Security • Cloud Architecture • 0-to-1 Global Scaling',
  tagline: 'AI Strategy · Enterprise Security · Cloud Architecture',
  location: 'Harur, Tamil Nadu, India',
  email: 'jothibasuofficial@gmail.com',
  avatar: ROOT + 'assets/images/profile.jpg',
  resume: ROOT + '2019/docs/Jothibasu_New.pdf',
  bio: 'Co-Founder & Chief Technology & Security Officer at Smart Audit, and a 2x tech founder. Most technology leaders either know how to innovate fast with AI and cloud, or how to govern and secure at enterprise scale. Having built two companies from the ground up, I bridge both. Over the past decade my career has evolved from writing the first lines of full-stack code to leading AI-driven product architecture, engineering execution and cybersecurity governance at the executive level.',
  philosophy: 'AI and infrastructure are never science experiments; they must be commercial engines that drive measurable customer value, operational speed and competitive advantage.',
  focus: [
    ['AI Strategy & Production Engineering', 'Embedding practical, scalable AI capabilities into core products while maintaining accuracy, reliability and ROI.'],
    ['AI Governance, Cybersecurity & Risk', 'Securing enterprise data, cloud ecosystems and AI workflows to meet strict global compliance and audit standards.'],
    ['0-to-1 Global Product Scaling', 'Taking ambitious concepts from early architecture to resilient, multi-market software platforms.'],
    ['Founder-to-Boardroom Leadership', 'Aligning technical roadmaps, security posture and AI investments directly with commercial growth.']
  ],
  topSkills: ['Cloud Security', 'Threat & Vulnerability Management', 'Data Encryption Standard (DES)'],
  languages: [['Tamil', 'Native or bilingual'], ['English', 'Full professional']],
  certifications: ['Certified System Architect'],
  links: {
    github: 'https://github.com/jothibasuofficial',
    githubWork: 'https://github.com/jothibasu-smartaudit',
    blog: 'https://learnfromzero.blogspot.in',
    linkedin: 'https://www.linkedin.com/in/jothibasuofficial/',
    medium: 'https://medium.com/@jothibasuofficial',
    twitter: 'https://twitter.com/ImJothiBasu',
    facebook: 'https://www.facebook.com/Jothibasu.officialpage'
  }
};

// Projects come from the shared catalogue (../../assets/js/projects/, based on 2019/projects/*.html).
function _flat(stack) { var out = []; Object.keys(stack).forEach(function (k) { stack[k].forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); }); }); return out; }
var PROJECTS = PROJECT_CATALOG.map(function (c) {
  var pre = function (x) { return ROOT + x; };
  return {
    id: c.id, name: c.name, kind: c.kind, category: c.category, color: c.color, mobile: !!c.mobile, featured: !!c.featured,
    keywords: c.keywords || [], domain: c.domain, platform: c.platform, role: c.role, tagline: c.tagline, desc: c.summary,
    features: c.features, responsibilities: c.responsibilities, engineering: c.engineering, stack: c.stack, tech: _flat(c.stack),
    link: c.link || '', linkLabel: c.linkLabel || '', altLink: c.altLink || '', altLabel: c.altLabel || '', demo: c.demo || '',
    thumb: pre(webImage(c.cover, 960)), images: c.images.map(pre)
  };
});

// Playgrounds (each opens inside the OS Safari) come from the site-wide catalogue (../../assets/js/playgrounds/), the single
// source of truth shared with experiments/index.html. Only live entries with macOS folder art appear here.
var LABS = (typeof PLAYGROUND_CATALOG !== 'undefined' ? PLAYGROUND_CATALOG : [])
  .filter(function (p) { return p.status === 'live' && p.os; })
  .map(function (p) {
    return { id: p.os.id, name: p.name, glyph: p.os.glyph, c1: p.os.c1, c2: p.os.c2, topic: p.os.topic, desc: p.summary, path: 'experiments/' + p.path };
  });

var ARTICLES = [
  { id: 'thirst', title: 'The Big Thirst: Is AI Taking Our Water?', topic: 'AI & Sustainability', source: 'Medium', cover: ROOT + 'assets/images/blog/big-thirst.svg', url: 'https://medium.com/@jothibasuofficial/the-big-thirst-is-ai-taking-our-water-434f42b736a5', desc: 'Every prompt has a water bill. Where data centers use it, and how smarter cooling can cut it.' },
  { id: 'prompt', title: 'AI Prompt-to-Life: “Hey Omnitrix, Give Me the Perfect Alien for This Situation”', topic: 'AI & Prompting', source: 'Medium', cover: ROOT + 'assets/images/blog/prompt-to-life.svg', url: 'https://medium.com/@jothibasuofficial/ai-prompt-to-life-hey-omnitrix-give-me-the-perfect-alien-for-this-situation-9fda6e8b4c81', desc: 'AI can help with almost anything, if you ask well. Why clear, specific prompts get better answers.' },
  { id: 'y2038', title: 'Want to know about the year 2038?', topic: 'Computing', source: 'Medium', cover: ROOT + 'assets/images/blog/year-2038.svg', url: 'https://medium.com/@jothibasuofficial/want-to-know-about-the-year-2038-af074b46d268', desc: 'On 19 January 2038, many 32-bit clocks run out of numbers. What could break, and how it gets fixed.' },
  { id: 'eng', title: 'Engineering: Computer Science — Is it the right career?', topic: 'Career Strategy', source: 'LinkedIn', cover: ROOT + '2019/img/blog/engineering.jpeg', url: 'https://www.linkedin.com/pulse/engineering-computer-science-what-good-choose-your-career-jothi-basu/', desc: 'Application of scientific, economic, and practical knowledge in order to design and maintain structures.' },
  { id: 'time', title: 'Why There Are 24 Hours In A Day And 60 Minutes In An Hour?', topic: 'Physics & History', source: 'Medium', cover: ROOT + '2019/img/blog/time.gif', url: 'https://medium.com/@jothibasuofficial/why-there-are-24-hours-in-a-day-and-60-minutes-in-an-hour-b670879cbe99', desc: 'Exploring how we organize our time and why it is the way it is.' },
  { id: 'c', title: 'Why C Should be your First Programming Language?', topic: 'Programming', source: 'Learn From Zero', cover: ROOT + '2019/img/blog/c_lang.jpg', url: 'https://learnfromzero.blogspot.com/2016/11/why-c-should-be-your-first-programming.html', desc: 'The most beautiful and charming language that lays the foundation for all modern software engineering.' },
  { id: 'autoscale', title: 'Auto Scaling and Deployment of Node.js', topic: 'DevOps', source: 'Medium', cover: ROOT + 'assets/images/blog/autoscale-node.svg', url: 'https://medium.com/@jothibasuofficial/auto-scaling-and-deployment-of-node-js-327b381a95d8', desc: 'Packing an Express app in Docker and scaling it on Google Kubernetes Engine with GitHub Actions.' },
  { id: 'happiness', title: 'Can you program happiness?', topic: 'Technology & Life', source: 'Medium', cover: ROOT + 'assets/images/blog/program-happiness.svg', url: 'https://medium.com/@jothibasuofficial/can-you-program-happiness-83ac440fac51', desc: 'Why technology should serve people, not replace their judgment.' },
  { id: 'palindrome', title: 'Palindrome Linked List Check', topic: 'Algorithms', source: 'Blogger', cover: ROOT + '2019/img/blog/linked-list.png', url: 'https://welcometojothibasu.blogspot.com/2017/11/check-if-linked-list-of-integers-is.html', desc: 'How to check whether a linked list of integers is a palindrome.' },
  { id: 'lifi', title: 'Data Transfers at Gigabits to Terabits', topic: 'Network', source: 'Blogger', cover: ROOT + '2019/img/blog/lifi.jpg', url: 'https://smartupgradersontechnology.blogspot.com/2016/11/data-transfers-at-gigabits-to-terabits.html', desc: 'Li-Fi and the road to terabit wireless data transfer.' }
];

var ARCHIVE = [
  { title: 'Math and Nature', url: 'https://learnfromzero.blogspot.com/2017/06/math-and-nature.html', cover: ROOT + '2019/img/blog/math.jpg' },
  { title: "Earth's End Points", url: 'https://learnfromzero.blogspot.com/2016/12/earths-north-end-and-south-end.html', cover: ROOT + '2019/img/blog/earth.jpg' },
  { title: 'Algorithms That Dominate Our World', url: 'https://learnfromzero.blogspot.com/2017/06/algorithms-that-dominate-our-world.html', cover: ROOT + '2019/img/blog/algorithms.jpg' },
  { title: 'Where Do Deleted Files Go?', url: 'https://learnfromzero.blogspot.com/2017/02/where-do-deleted-files-go.html', cover: ROOT + '2019/img/blog/files.jpeg' },
  { title: 'Cloud Playlist', url: 'https://www.youtube.com/playlist?list=PLYc3s0QbCO6-oqLP_lB9sKAlDxz3e2Muo', cover: '' }
];

// Sites the in-OS Safari knows about (display URL → metadata). 'src' means it can be embedded.
function projectDesc(id) { return PROJECTS.filter(function (p) { return p.id === id; })[0].desc; }
var SITES = {
  'jothibasuofficial.github.io': { title: 'Jothibasu — Co-Founder & CTSO', src: JB.address.page(ROOT), desc: 'The main portfolio.' },
  'jothibasuofficial.github.io/experiments': { title: 'Interactive Playgrounds', src: JB.address.page(ROOT + 'experiments/'), desc: 'Interactive playgrounds for growing engineers.' },
  'developer.exchange-data.com': { title: 'EDI Client Portal', ext: 'https://developer.exchange-data.com/', img: ROOT + '2019/img/projects/edi/home.png', desc: projectDesc('edi') },
  'smartaudit.co': { title: 'Smart Audit', ext: 'https://smartaudit.co', img: ROOT + 'assets/images/projects/smart-audit/home.png', desc: projectDesc('smartaudit') },
  'compliancebox.co': { title: 'Compliance Box', ext: 'https://compliancebox.co', img: ROOT + 'assets/images/projects/compliance-box/hero.png', desc: projectDesc('compliancebox') },
  'glukoin.com': { title: 'GLUKOIN®', ext: 'https://glukoin.com', img: ROOT + '2019/img/projects/glukoin/home.png', desc: projectDesc('glukoin-web') },
  'strakin.com': { title: 'Strakin Technologies', ext: 'http://strakin.com', img: ROOT + '2019/img/projects/strakin/home.png', desc: projectDesc('strakin') },
  'github.com/jothibasuofficial': { title: 'jothibasuofficial on GitHub', ext: PERSON.links.github, desc: 'Source code and open projects.' },
  'github.com/jothibasu-smartaudit': { title: 'jothibasu-smartaudit on GitHub', ext: PERSON.links.githubWork, desc: 'Smart Audit engineering work on GitHub.' },
  'linkedin.com/in/jothibasuofficial': { title: 'Jothibasu on LinkedIn', ext: PERSON.links.linkedin, desc: 'Professional profile, recommendations and experience.' },
  'medium.com/@jothibasuofficial': { title: 'Jothibasu on Medium', ext: PERSON.links.medium, desc: 'Latest writing and thought leadership.' }
};
LABS.forEach(function (l) {
  SITES['jothibasuofficial.github.io/' + l.path.replace(/\/$/, '')] = { title: l.name, src: JB.address.page(ROOT + l.path), desc: l.desc };
});
