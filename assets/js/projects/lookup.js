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
