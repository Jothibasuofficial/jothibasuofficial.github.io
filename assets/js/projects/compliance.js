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
  engineering: [
    'MERN stack end to end: MongoDB, Express, React and Node.js',
    'Hosted on AWS and running in production',
    'Refinitiv World-Check One integration for screening',
    'Monitoring service that re-checks clients and raises alerts when something changes',
    'Credit-based scanning, with a history of every search',
    'CDD reports generated as PDF documents',
    'Enterprise-ready workflow with review stages, sign-off and activity logs',
    'Risk scoring across customer, geography, service, industry and delivery channel',
    'Reminders ahead of ID expiry and checks that are due',
    'Interface designed in Sketch and specified in Zeplin'
  ],
  stack: {
    Frontend: ['React', 'JavaScript', 'HTML5', 'CSS3'],
    Backend: ['Node.js', 'Express'],
    Data: ['MongoDB'],
    Infrastructure: ['AWS'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin'],
    Tools: ['Git', 'npm', 'Postman', 'VS Code']
  },
  link: 'https://compliancebox.co', linkLabel: 'Visit compliancebox.co',
  cover: 'assets/images/projects/compliance-box/demo.jpg',
  images: ['hero.png', 'dashboard.png', 'cdd-dashboard.png', 'workflow.png'].map(function (f) { return 'assets/images/projects/compliance-box/' + f; })
});
