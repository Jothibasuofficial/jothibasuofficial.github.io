/* Experience, education and skills. */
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
