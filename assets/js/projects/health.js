/* Projects: health. */
PROJECT_CATALOG.push({
  id: 'glukoin-web', name: 'GLUKOIN® Web', kind: 'SaaS', color: '#FF375F',
  category: 'Digital Health Platform', domain: 'Healthcare', platform: 'Web',
  role: 'Full Stack Engineer',
  tagline: 'Organize all your health reports in a single place',
  summary: 'A health management platform that helps people with diabetes manage their health better. It tracks health constantly and keeps every record in one place, with visual reports, live lab status updates and a community of friends and family.',
  features: [
    ['Medical record management', 'Keep every medical record in a single, organised place.', 'library|Blood test,Scan,Prescription|All records'],
    ['Visual reports', 'Turn lab values into charts that are easy to read at a glance.', 'chart'],
    ['Family and community', 'Invite friends and family and build a supportive community.', 'community|You'],
    ['Live lab status', 'Live updates on the status of your lab reports.', 'status|Sample collected,In the lab,Report ready'],
    ['Secure sharing', 'Share reports with the people you choose.', 'share'],
    ['Diabetes tracking', 'Track diabetic markers over time.', 'glucose|Healthy range']
  ],
  responsibilities: ['Full-stack development', 'Production deployment'],
  engineering: ['Real-time communication with WebRTC', 'Redis for session and cache performance', 'HAProxy load balancing in front of the application tier', 'Hosted on DigitalOcean', 'Motion and brand assets produced in After Effects and Illustrator'],
  stack: { Frontend: ['Angular', 'HTML5', 'CSS3'], Backend: ['Node.js', 'WebRTC'], Data: ['MySQL', 'Redis'], Infrastructure: ['HAProxy', 'DigitalOcean'], Design: ['Photoshop', 'Illustrator', 'After Effects'] },
  link: 'https://glukoin.com', linkLabel: 'Visit glukoin.com', demo: 'https://www.youtube.com/watch?v=jJufuPuTzLM',
  cover: '2019/img/projects/glukoin/demo.jpg',
  images: ['home.png', 'social.png', 'profile.png'].map(function (f) { return '2019/img/projects/glukoin/' + f; })
}, {
  id: 'glukoin-mobile', name: 'Glukoin Mobile App', kind: 'Mobile', color: '#30D158', mobile: true,
  category: 'Digital Health · Mobile', domain: 'Healthcare', platform: 'iOS & Android',
  role: 'Full Stack Developer',
  tagline: 'Organize all your health reports in a single place',
  summary: 'The mobile companion to Glukoin. Labs powered by Glukoin push live report status to patients, who can collect lab reports or create manual ones and keep all of their health data organised in one app.',
  features: [
    ['Live status from labs', 'Glukoin-powered labs push live report status so you can plan your day.', 'status|Sample collected,In the lab,Report ready'],
    ['One place for every report', 'Collect lab reports or create manual ones and keep them organised.', 'library|Lab report,Manual entry,Lab report|All reports'],
    ['Visual risk indications', 'Lab tests and risk levels are shown visually, so insight takes seconds.', 'gauge|Glucose,HbA1c,Lipids|Low risk'],
    ['Glucose timeline', 'Track glucose levels across a timeline and see how they fluctuate.', 'glucose|Healthy range']
  ],
  responsibilities: ['Full-stack development', 'Built from scratch to publishing', 'Managed releases on Google Play and the App Store'],
  engineering: ['One React Native codebase shipped to iOS and Android', 'Visual risk indicators that turn lab values into at-a-glance insight', 'Node.js and MySQL back end', 'Design hand-off with Sketch and Zeplin'],
  stack: { Mobile: ['React Native'], Backend: ['Node.js'], Data: ['MySQL'], Design: ['Sketch', 'Zeplin', 'Illustrator'] },
  link: 'https://play.google.com/store/apps/details?id=com.strakin.glukoin', linkLabel: 'Get it on Google Play',
  altLink: 'https://apps.apple.com/in/app/glukoin/id1467328465', altLabel: 'Download on the App Store',
  cover: '2019/img/projects/glukoin-mobile-app/demo.jpg',
  images: ['login.jpg', 'dashboard.jpg', 'profile.jpg'].map(function (f) { return '2019/img/projects/glukoin-mobile-app/' + f; })
}, {
  id: 'glims', name: 'Glukoin LIMS', kind: 'SaaS', color: '#64D2FF',
  category: 'Laboratory Information Management', domain: 'Healthcare', platform: 'Web · cloud-based',
  role: 'Full Stack Engineer',
  tagline: 'Cloud-based lab management software',
  summary: 'A simple, smart lab workflow management system. It handles billing, staff access, print layouts and revenue reporting for laboratories, including those that operate across multiple branches.',
  features: [
    ['Smart billing', 'Fast, accurate billing for every test and order.', 'invoice|Invoice|Blood panel,Glucose,Report|Paid'],
    ['Workflow management', 'Move samples and reports through the lab with less friction.', 'kanban|Received,In lab,Reported'],
    ['Role-based staff access', 'Give each person access to only what their role needs.', 'roles|Front desk,Technician,Manager|Billing,Tests,Reports'],
    ['Dynamic print configuration', 'Configure report and invoice layouts to match the lab.', 'layout'],
    ['Revenue reports', 'Smart, easy revenue reporting for owners and managers.', 'chart'],
    ['Multi-branch management', 'Run several branches from a single system.', 'community|HQ|places']
  ],
  responsibilities: ['Full-stack development', 'Production deployment'],
  engineering: ['MariaDB Galera cluster for a highly available multi-node database', 'Role-based access control across staff and branches', 'Cloud hosting on DigitalOcean'],
  stack: { Frontend: ['Angular'], Backend: ['Node.js'], Data: ['MySQL', 'MariaDB Galera Cluster'], Infrastructure: ['DigitalOcean'] },
  link: 'https://glukoin.com/#/lims', linkLabel: 'Visit Glukoin LIMS',
  cover: '2019/img/projects/glims/demo.jpg',
  images: ['stats.png', 'roles.png', 'help.png'].map(function (f) { return '2019/img/projects/glims/' + f; })
});
