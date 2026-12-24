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
  engineering: [
    'ISO 27001 certified, with SOC 2 controls, daily backups and redundant infrastructure',
    'Hosted on AWS in isolated VPCs with role-based access control and a web application firewall',
    'TLS everywhere with HSTS, plus multi-factor authentication',
    'MongoDB Atlas with dual redundancy; Node.js services, Redis for caching',
    'Smart AI features for mapping, analytics and evidence review',
    'Secure-by-design and DevSecOps practices across the delivery pipeline',
    'Services packaged with Docker, on Kubernetes and Amazon ECS',
    'Route 53, CloudFront and Elastic Load Balancing in front of the application, with CloudWatch behind it',
    'Integrations with QuickBooks, Xero and Zoho Books, plus Excel, CSV and SAF-T files',
    'React, Redux and Ant Design for the audit workspace',
    'Multi-tenant design that keeps the data of every firm separate',
    'Audit files locked and archived at sign-off, so the record stays as it was signed'
  ],
  stack: {
    Frontend: ['React', 'Redux', 'React Native', 'JavaScript', 'Ant Design', 'EJS', 'jQuery', 'HTML5', 'CSS3', 'Sass', 'Bootstrap'],
    Backend: ['Node.js', 'Express'],
    Data: ['MongoDB', 'Redis'],
    Infrastructure: ['AWS', 'Amazon EC2', 'Amazon S3', 'CloudFront', 'Amazon ECS', 'Elastic Load Balancing', 'Route 53', 'CloudWatch', 'Amazon SES', 'Docker', 'Kubernetes', 'Google Cloud', 'Compute Engine', 'App Engine'],
    Services: ['PayPal', 'Intercom', 'Google Drive', 'Dropbox'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin', 'Illustrator'],
    Tools: ['Git', 'GitHub', 'Postman', 'VS Code', 'Sublime Text', 'Sourcetree', 'Slack', 'Trello', 'Google Workspace', 'Gmail']
  },
  link: 'https://smartaudit.co', linkLabel: 'Visit smartaudit.co',
  cover: 'assets/images/projects/smart-audit/demo.jpg',
  images: ['hero.png', 'import.png', 'email-preview.gif'].map(function (f) { return 'assets/images/projects/smart-audit/' + f; })
});
