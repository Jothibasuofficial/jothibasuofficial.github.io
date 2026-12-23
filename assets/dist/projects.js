/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */

/* ---- assets/js/projects/smart-audit.js ---- */
/* Shared project catalogue: single source of truth for the classic site (index.html)
 * and the macOS view (experiments/os-portfolio). Content is based on 2019/projects/*.html.
 * All paths are relative to the site root; the OS view prefixes them with its ROOT. */
var PROJECT_CATALOG = [];

PROJECT_CATALOG.push({
  id: 'smartaudit', name: 'Smart Audit', kind: 'SaaS', color: '#0A84FF', featured: true,
  category: 'AI-Powered Audit Software', domain: 'Finance', platform: 'Web · multi-tenant SaaS',
  role: 'Full Stack Engineer → Co-Founder & CTSO',
  tagline: 'Smart AI embedded audit workflow software',
  summary: 'Cloud audit software for accounting firms that runs the whole engagement (planning, risk, fieldwork, review and reporting) in one paperless file. ISA-aligned methodology, Smart AI for trial-balance mapping, journal-entry analytics and evidence review, and an archived, locked file at sign-off. ISO 27001 certified and used by audit firms, networks and institutes globally.',
  features: [
    ['ISA-aligned methodology', 'Customisable audit workflows and templates built around the International Standards on Auditing.', 'checklist|ISA workflow|Planning,Risk assessment,Fieldwork,Conclusion'],
    ['Smart AI trial-balance import', 'Bring in Excel, CSV, QuickBooks, Xero, Zoho Books or SAF-T and auto-map accounts using AI plus historical mapping.', 'mapping|Your file|Bank,Sales,Rent|Accounts|Revenue,Cash,Occupancy'],
    ['Risk & controls assessment', 'Built-in risk library to assess risks and link them to responses.', 'mapping|Risks|Fraud,Estimates,Revenue|Responses|Recalculate,Test entries,Cut-off test'],
    ['AI-assisted data analytics', 'Journal-entry testing with risk scores, hit types and sampling, tied back to the trial balance.', 'scatter'],
    ['AI-assisted substantive testing', 'Document analysis and evidence extraction to speed up testing.', 'docscan|Date,Supplier,Amount'],
    ['Materiality & sampling', 'Materiality calculator and statistical or non-statistical sampling with system-calculated sizes.', 'sampling|All transactions|In the sample'],
    ['Working trial balance to financials', 'Trial balance flows to lead schedules, financial statements and notes, with automated misstatement tracking.', 'flow|Trial balance,Lead schedules,Financials'],
    ['Review & e-signature', 'Review management with raised and cleared points, plus integrated e-signature.', 'signature|Audit report|Partner'],
    ['Client portal & confirmations', 'Request documents and manage confirmations with clients in one place.', 'request|Bank letter, please|letter.pdf|Confirmed'],
    ['Reporting & practice tools', 'Audit report and letter drafting, ISQM and ISCA content, internal audit module and practice management.', 'report|Audit report']
  ],
  responsibilities: ['Architecture, full-stack development and production deployment', 'Technology leadership as CTO (2020–2025)', 'Technology, AI and security leadership as Co-Founder & CTSO (2025–present)'],
  engineering: ['ISO 27001 certified, with SOC 2 controls, daily backups and redundant infrastructure', 'Hosted on AWS in isolated VPCs with role-based access control and a web application firewall', 'TLS everywhere with HSTS, plus multi-factor authentication', 'MongoDB Atlas with dual redundancy; Node.js services, Redis for caching', 'Smart AI features for mapping, analytics and evidence review', 'Secure-by-design and DevSecOps practices across the delivery pipeline'],
  stack: { Frontend: ['React', 'Ant Design', 'EJS', 'jQuery', 'HTML5', 'CSS3', 'Bootstrap'], Backend: ['Node.js', 'Express'], Data: ['MongoDB', 'Redis'], Infrastructure: ['AWS', 'Docker', 'Kubernetes'], Design: ['Photoshop', 'Illustrator', 'Sketch'] },
  link: 'https://smartaudit.co', linkLabel: 'Visit smartaudit.co',
  cover: 'assets/images/projects/smart-audit/demo.jpg',
  images: ['hero.png', 'import.png', 'email-preview.gif'].map(function (f) { return 'assets/images/projects/smart-audit/' + f; })
});

/* ---- assets/js/projects/compliance.js ---- */
/* Projects: compliance. */
PROJECT_CATALOG.push({
  id: 'compliancebox', name: 'Compliance Box', kind: 'SaaS', color: '#3B4FF0',
  category: 'AML & Customer Due Diligence Software', domain: 'Finance', platform: 'Web · SaaS',
  role: 'Full Stack Engineer',
  tagline: 'Smart customer due diligence (CDD) platform',
  summary: 'Customer due diligence software for regulated firms. It guides a team through KYC and KYB checks, AML screening, risk assessment and sign-off in one client file, then keeps watch as the client’s risk changes. Built from scratch to production on the MERN stack and AWS, for accountants, company secretaries, solicitors, fund administrators, real estate agents and jewellers.',
  features: [
    ['KYC and KYB onboarding', 'A guided workflow for individuals and companies, including identity checks and verification of ultimate owners.', 'idcheck'],
    ['AML screening', 'Screen clients against PEP, sanctions, regulatory watchlist and adverse-media data, as part of onboarding.', 'screening'],
    ['Smart match resolution', 'Work through possible matches quickly, with missed matches kept to a minimum.', 'match'],
    ['Risk-based assessment', 'Rate each client high, medium or low across customer, geography, service, industry and delivery-channel risk.', 'gauge|Customer,Geography,Service|Low risk'],
    ['Enhanced due diligence', 'Risk indicators raise alerts, so higher-risk clients get a closer look.', 'alert'],
    ['Ongoing monitoring', 'Continual screening, with alerts for new matches, checks that are due and IDs about to expire.', 'monitor|New match,Check due,ID expiring|Watching'],
    ['Supporting documents', 'Attach the evidence behind each detail and see what is still missing.', 'slots|Passport,Address proof,Company file,Bank letter'],
    ['CDD reports and signature', 'Preview the full CDD form, download it as a PDF and send it for client signature.', 'signature|CDD form|Client'],
    ['Review and sign-off', 'Prepared, reviewed and signed-off stages, with a log of who did what.', 'stages|Prepared,Reviewed,Signed off'],
    ['Compliance dashboard', 'Clients, screenings, monitored cases and upcoming actions on one screen.', 'dashboard|Clients,Screenings,Monitoring,Upcoming']
  ],
  responsibilities: ['Built from scratch to production', 'Architecture, full-stack development and AWS deployment', 'Product design in Sketch, handed off through Zeplin'],
  engineering: ['MERN stack end to end: MongoDB, Express, React and Node.js', 'Hosted on AWS and running in production', 'Refinitiv World-Check One integration for screening', 'Monitoring service that re-checks clients and raises alerts when something changes', 'Credit-based scanning, with a history of every search', 'CDD reports generated as PDF documents', 'Enterprise-ready workflow with review stages, sign-off and activity logs', 'Interface designed in Sketch and specified in Zeplin'],
  stack: { Frontend: ['React', 'JavaScript', 'HTML5', 'CSS3'], Backend: ['Node.js', 'Express'], Data: ['MongoDB'], Infrastructure: ['AWS'], Design: ['Sketch', 'Zeplin'] },
  link: 'https://compliancebox.co', linkLabel: 'Visit compliancebox.co',
  cover: 'assets/images/projects/compliance-box/demo.jpg',
  images: ['hero.png', 'dashboard.png', 'cdd-dashboard.png', 'workflow.png'].map(function (f) { return 'assets/images/projects/compliance-box/' + f; })
});

/* ---- assets/js/projects/health.js ---- */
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

/* ---- assets/js/projects/platforms.js ---- */
/* Projects: platforms. */
PROJECT_CATALOG.push({
  id: '121event', name: '121Event', kind: 'Mobile', color: '#FF9F0A', mobile: true,
  category: 'Event Booking & Attendance', domain: 'Event Management', platform: 'iOS & Android',
  role: 'Front End Developer',
  tagline: 'End-to-end conference booking solution',
  summary: 'A complete solution to automate conference booking and QR validation. The mobile app is designed for conference staff to monitor booking status, scan QR codes to validate tickets and get an instant attendance report.',
  features: [
    ['Paperless QR ticketing', 'Go paperless with QR-based tickets and mobile validation.', 'qr|Come in'],
    ['Booking summary', 'See registrations and the total amount collected at a glance.', 'dashboard|Registered,Paid,Pending,Refunded'],
    ['Booking history & invoices', 'Review past bookings and previous invoices.', 'invoice|Booking|Entry pass,Workshop,Lunch|Paid'],
    ['Live ticket status', 'Know the status of every ticket in real time.', 'status|Booked,Paid,Checked in'],
    ['Instant attendance report', 'Scan on entry and get attendance reports straight away.', 'sampling|Registered guests|Checked in|most']
  ],
  responsibilities: ['Requirements gathering', 'Design and development of the React Native application', 'Managed releases on Google Play and the App Store'],
  engineering: ['Single React Native codebase for iOS and Android', 'On-device QR scanning for fast ticket validation at the door', 'UI assets created in Adobe Illustrator'],
  stack: { Mobile: ['React Native', 'JavaScript'], Design: ['Illustrator'] },
  link: 'https://play.google.com/store/apps/details?id=com.one2one', linkLabel: 'Get it on Google Play',
  altLink: 'https://apps.apple.com/us/app/121event/id1467348070', altLabel: 'Download on the App Store',
  cover: '2019/img/projects/121Event/demo.jpg',
  images: ['agenda.png', 'ticket.png', 'booking.png'].map(function (f) { return '2019/img/projects/121Event/' + f; })
}, {
  id: 'edi', name: 'EDI Client Portal', kind: 'SaaS', color: '#5E5CE6',
  category: 'Developer & API Subscription Management', domain: 'Fintech', platform: 'Web',
  role: 'Full Stack Engineer',
  tagline: 'Manage a client’s developer subscriptions',
  summary: 'A client portal for a financial data provider. Developers subscribe to the client’s different financial data products and see their API usage, while an admin portal lets the client manage every subscription.',
  features: [
    ['Developer subscription management', 'Subscriptions for the client’s different financial data service products.', 'subs'],
    ['API usage statistics', 'Usage stats so developers can see how they consume each API.', 'chart|Mon,Tue,Wed,Thu,Fri,Sat'],
    ['Admin portal', 'The client manages developer subscriptions from one place.', 'roles|Developer,Support,Admin|Usage,Plans,Users']
  ],
  responsibilities: ['Full-stack development', 'Delivered from scratch to deployment'],
  engineering: ['Tyk API gateway in front of the data products', 'Containerised with Docker and orchestrated on Kubernetes on Google Cloud', 'Java and Spring Boot services alongside the Node.js server'],
  stack: { Frontend: ['Handlebars', 'jQuery', 'HTML5', 'CSS3', 'Bootstrap'], Backend: ['Node.js', 'Express', 'Java', 'Spring Boot'], Data: ['MongoDB'], Infrastructure: ['Tyk', 'Docker', 'Kubernetes', 'Google Cloud'], Design: ['Photoshop', 'Illustrator', 'After Effects', 'Sketch'] },
  link: 'https://developer.exchange-data.com/', linkLabel: 'Visit developer portal',
  cover: '2019/img/projects/edi/demo.jpg',
  images: ['home.png', 'dashboard.png', 'stats_user.png', 'stats_admin.png'].map(function (f) { return '2019/img/projects/edi/' + f; })
});

/* ---- assets/js/projects/websites.js ---- */
/* Projects: websites. */
PROJECT_CATALOG.push({
  id: 'strakin', name: 'Strakin.com', kind: 'Web', color: '#BF5AF2',
  category: 'Corporate Website', domain: 'Web Development', platform: 'Web',
  role: 'Front End Developer',
  tagline: 'Company portfolio website',
  summary: 'The company website for Strakin Technologies, designed and developed end to end: brand-led visual design, a clear services story and a showcase of the company’s work.',
  features: [
    ['Brand-led design', 'A visual identity carried consistently across the site.', 'brand'],
    ['Portfolio showcase', 'The company’s projects presented clearly.', 'gallery'],
    ['Responsive layout', 'Built to work across screen sizes.', 'responsive']
  ],
  responsibilities: ['Design and front-end development'],
  engineering: ['Responsive layout on Bootstrap', 'Graphics produced in Photoshop and Illustrator'],
  stack: { Frontend: ['HTML5', 'CSS3', 'Bootstrap', 'JavaScript'], Design: ['Photoshop', 'Illustrator'] },
  link: 'http://strakin.com', linkLabel: 'Visit strakin.com',
  cover: '2019/img/projects/strakin/home.png',
  images: ['home.png', 'about.png', 'project.png'].map(function (f) { return '2019/img/projects/strakin/' + f; })
});

/* ---- assets/js/projects/lookup.js ---- */
/* Keywords: used for search, meta tags and structured data in both views. */
var PROJECT_KEYWORDS = {
  'smartaudit': ['audit software', 'AI audit software', 'audit workflow', 'workpapers', 'paperless audit', 'ISA', 'ISQM', 'ISO 27001', 'trial balance mapping', 'journal entry testing', 'audit sampling', 'materiality', 'e-signature', 'client portal', 'accounting firms'],
  'compliancebox': ['AML software', 'customer due diligence', 'KYC', 'KYB', 'CDD', 'enhanced due diligence', 'PEP screening', 'sanctions screening', 'ongoing monitoring', 'risk assessment', 'beneficial ownership', 'compliance software', 'RegTech', 'MERN stack'],
  'glukoin-web': ['diabetes management', 'health records', 'lab reports', 'patient portal', 'healthcare SaaS', 'real-time updates', 'WebRTC', 'health community'],
  'glukoin-mobile': ['diabetes tracking', 'glucose monitoring', 'lab report tracking', 'health app', 'mHealth', 'React Native', 'iOS', 'Android'],
  'glims': ['LIMS', 'laboratory software', 'lab billing', 'lab workflow', 'multi-branch', 'revenue reports', 'role-based access'],
  '121event': ['event management', 'conference booking', 'QR ticketing', 'ticket validation', 'attendance report', 'mobile app', 'React Native'],
  'edi': ['API gateway', 'developer portal', 'API subscriptions', 'API usage analytics', 'financial data', 'fintech', 'admin portal'],
  'strakin': ['corporate website', 'company portfolio', 'responsive web design', 'brand design', 'front-end development']
};
PROJECT_CATALOG.forEach(function (p) { p.keywords = PROJECT_KEYWORDS[p.id] || []; });

/* Path of the right-sized WebP copy of an image, made by tools/build.mjs (widths: 480, 960, and 2000 for screens). */
function webImage(src, width) {
  return 'assets/images/web/' + src.replace(/^(2019\/img|assets\/images)\/(projects\/)?/, '').replace(/\.\w+$/, '').replace(/[^\w-]+|_/g, '-').toLowerCase() + '-' + width + '.webp';
}

/* Technology icons: 'svg' = file in 2019/img/brands, 'fa' = Font Awesome class (classic site only).
 * The macOS view uses the svg when present and a monogram otherwise. */
var TECH_META = {
  'React Native': { svg: 'react-native' }, 'React': { fa: 'fa-brands fa-react' }, 'Angular': { svg: 'angular' }, 'Node.js': { svg: 'nodejs' },
  'Express': { fa: 'fa-solid fa-server' }, 'MySQL': { svg: 'mysql' }, 'MongoDB': { svg: 'mongodb' }, 'Redis': { svg: 'redis' },
  'MariaDB Galera Cluster': { fa: 'fa-solid fa-database' }, 'Docker': { svg: 'docker' }, 'Kubernetes': { svg: 'kubernets' },
  'Google Cloud': { svg: 'google-cloud' }, 'AWS': { svg: 'aws' }, 'DigitalOcean': { svg: 'digitalocean' }, 'HAProxy': { fa: 'fa-solid fa-network-wired' },
  'Tyk': { fa: 'fa-solid fa-route' }, 'HTML5': { svg: 'html' }, 'CSS3': { svg: 'css' }, 'Bootstrap': { svg: 'bootstrap' }, 'jQuery': { svg: 'jquery' },
  'JavaScript': { svg: 'javascript' }, 'Java': { svg: 'java' }, 'Spring Boot': { fa: 'fa-solid fa-leaf' }, 'WebRTC': { svg: 'webrtc' },
  'Ant Design': { fa: 'fa-solid fa-cubes' }, 'EJS': { fa: 'fa-solid fa-code' }, 'Handlebars': { fa: 'fa-solid fa-code' },
  'Photoshop': { svg: 'photoshop' }, 'Illustrator': { svg: 'illustrator' }, 'Sketch': { svg: 'sketch' }, 'After Effects': { svg: 'after-effects' }, 'Zeplin': { fa: 'fa-solid fa-pen-ruler' }
};
