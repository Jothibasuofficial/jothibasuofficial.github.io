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

// Projects come from the shared catalogue (../../assets/js/projects.js, based on 2019/projects/*.html).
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

// Playgrounds (each opens inside the OS Safari) come from the site-wide catalogue (../../assets/js/playgrounds.js), the single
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

var TESTIMONIALS = [
  { name: 'Stalin Subramani', role: 'Founder & CEO', org: 'Strakin', logo: ROOT + '2019/img/testimonials/strakin.png', text: 'One of the most interesting personality to work with, His energy and dedication is very high. He never hesitate to take any challenging work, and completes with high quality. He is the go to person if you want to get something done very quickly with high quality. He is a good team player, He make sure his team learns along with him. His dedication and composed attitude will take him to new heights.' },
  { name: 'Neeraj Yadav', role: 'Founder & Director', org: '121Event', logo: ROOT + '2019/img/testimonials/121Event.jpg', text: 'I have worked with Jothi for quite few months now, he has been excellent with his design inputs for the project. Jothi is excellent with his technical skills on React native, thorough professional and a great human being. I loved working with you Jothi on 121Event app and would love to work with you in future.' },
  { name: 'Manikandaprabhu', role: 'Co-founder', org: 'Search Anything', logo: ROOT + '2019/img/testimonials/search_anything.png', text: 'Jothibasu is one of the best among all people I have ever met and is a loyal student, understands complex matters. As I remember, Jothibasu was a very productive person and is a multi-skilled person with vast knowledge. He is careful, proactive, self motivated and intelligent team player. Both smart and professional. Highly recommended.' },
  { name: 'Sarada P. Satapathy', role: 'Senior Manager', org: 'Pegasystems', logo: ROOT + '2019/img/testimonials/pega.png', text: 'Jothi Basu was a vivid learner that I came across during the Tech Course I we deliver at his college under University Academic program. All the best to you in your upcoming career.' },
  { name: 'Arun N', role: 'Sys Admin', org: 'Acceletrade', logo: ROOT + '2019/img/testimonials/acceletrade.png', text: 'Jothi Basu is talented and hard working professional, He has strong technical skills and he is also a continuous learner. He can be trusted with any project and he will figure out the way to complete the project.' },
  { name: 'Annamalai Arunagiri', role: 'System Architect', org: 'HCL', logo: ROOT + '2019/img/testimonials/hcl.png', text: 'Jothibasu is such a technically skilled person and continuous learner, self disciplined and self learner, well planned person to do the task. Sometime, I surprised his dedication to his work.' },
  { name: 'Raghuvaran Modupalli', role: 'Data Scientist', org: 'Accenture AI', logo: ROOT + '2019/img/testimonials/accenture.png', text: "He's such a nice guy with lots of skills. Great skills in coding and such a humble, kind-earthed person." },
  { name: 'Sathiyaseelan Ravi', role: 'Software Engineer', org: 'Mphasis', logo: ROOT + '2019/img/testimonials/mphasis.png', text: 'He is Brilliant, Intelligence, smart and hardworking IT professional. A man with a B-Quadrant mindset. He is my mentor and advisor. He is well matured in every aspect of his life. He maintains a good network. He takes 100% responsibility for his work. He always has a different perspective in all matters.' }
];

var EXPERIENCE = [
  { role: 'Chief Technology & Security Officer', company: 'Smart Audit', period: 'Jun 2025 – Present', logo: ROOT + '2019/img/experience/smart-audit-new.png',
    points: ['Drive the combined product engineering vision and information security architecture to scale the Smart Audit platform safely.', 'Formally responsible for the strategic design, implementation and maintenance of compliance frameworks.', 'Oversee multi-tenant data isolation architecture, end-to-end data encryption strategies and system resilience protocols.', 'Embed DevSecOps practices and secure-by-design principles into the software development and deployment pipeline.', 'Act as the technical and security liaison for enterprise accounting and auditing clients during procurement and security reviews.'] },
  { role: 'Chief Technology Officer', company: 'Smart Audit', period: 'Jul 2020 – Jun 2025', logo: ROOT + '2019/img/experience/smart-audit-new.png',
    points: ['Set the vision for how technology is used in the company and ensured technological resources met short and long-term needs.', 'Outlined goals for research and development, and timelines for development and deployment of all technological services.', 'Made executive decisions on the company’s technological requirements and mentored team members.', 'Stayed on top of technology trends and ensured all technology practices adhered to regulatory standards.'] },
  { role: 'Full Stack Engineer', company: 'Smart Audit', period: 'Sep 2019 – Jul 2020', logo: ROOT + '2019/img/experience/smart-audit.png',
    points: ['Executed the full software development life cycle (SDLC) and wrote well-designed, testable code.', 'Produced specifications, determined operational feasibility and integrated software components into a fully functional system.', 'Troubleshot, debugged and upgraded existing systems; deployed programs and evaluated user feedback.'] },
  { role: 'Founding Engineer', company: 'Strakin Technologies Pvt Ltd', period: 'Jun 2018 – Aug 2019', logo: ROOT + '2019/img/experience/strakin.png',
    points: ['Engaged in all phases of the SDLC: gathering and analysing business requirements, responding to outages and creating application system models.', 'Coordinated with the Technical Director and collaborated on design and implementation of features.', 'Produced well-organized, optimized and documented source code; contributed to technical design documentation.'] },
  { role: 'Full Stack Engineer', company: 'Strakin Technologies Pvt Ltd', period: 'Oct 2017 – Feb 2018', logo: ROOT + '2019/img/experience/strakin.png',
    points: ['Worked with the core team to gain real-world software engineering experience in the development of software projects.', 'Solved problems as a team, explored new technologies and reported progress regularly.'] },
  { role: 'Founder & CEO', company: 'Search Anything', period: 'Jan 2016 – Apr 2022', logo: ROOT + '2019/img/experience/search_anything.png',
    points: ['Key to the inception and execution of Search Anything’s business model, including design and development of core operations.', 'Ran daily facets of the company, set the strategic vision and aligned initiatives with core values and culture.', 'Led development and implementation of products and services for clients across domestic and international markets.'] }
];

var EDUCATION = [
  { degree: 'Bachelor of Engineering — Computer Science Engineering', school: 'Chennai Institute of Technology', period: '2014 – 2018', note: 'Secured 8/10 CGPA' },
  { degree: 'Higher Secondary Course Certificate', school: 'Annai MHSS Nambipatty · State Board, Tamilnadu', period: '2012 – 2014', note: 'Secured 85.33%' },
  { degree: 'Secondary School Leaving Certificate', school: 'Annai MHSS Nambipatty · State Board, Tamilnadu', period: '2010 – 2012', note: 'Secured 88.8%' }
];

var SKILLS = {
  development: [
    ['React Native', 'react-native'], ['Angular', 'angular'], ['Node.js', 'nodejs'], ['JavaScript', 'javascript'], ['Java', 'java'],
    ['HTML5', 'html'], ['CSS3', 'css'], ['Bootstrap', 'bootstrap'], ['jQuery', 'jquery'],
    ['MongoDB', 'mongodb'], ['MySQL', 'mysql'], ['Redis', 'redis'], ['Kafka', 'kafka'], ['WebRTC', 'webrtc'],
    ['Docker', 'docker'], ['Kubernetes', 'kubernets'], ['AWS', 'aws'], ['Google Cloud', 'google-cloud'], ['DigitalOcean', 'digitalocean']
  ],
  design: [
    ['Sketch', 'sketch'], ['Adobe XD', 'xd'], ['Illustrator', 'illustrator'], ['Photoshop', 'photoshop'], ['Premiere Pro', 'premiere'], ['After Effects', 'after-effects']
  ]
};
function skillIcon(slug) { return ROOT + '2019/img/brands/' + slug + '.svg'; }

// Sites the in-OS Safari knows about (display URL → metadata). 'src' means it can be embedded.
function projectDesc(id) { return PROJECTS.filter(function (p) { return p.id === id; })[0].desc; }
var SITES = {
  'jothibasuofficial.github.io': { title: 'Jothibasu — Co-Founder & CTSO', src: ROOT + 'index.html', desc: 'The main portfolio.' },
  'jothibasuofficial.github.io/experiments': { title: 'Interactive Playgrounds', src: ROOT + 'experiments/index.html', desc: 'Interactive playgrounds for growing engineers.' },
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
  SITES['jothibasuofficial.github.io/' + l.path.replace('/index.html', '')] = { title: l.name, src: ROOT + l.path, desc: l.desc };
});
