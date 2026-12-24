/* Keywords: used for search, meta tags and structured data in both views. */
var PROJECT_KEYWORDS = {
  'smartaudit': ['audit software', 'AI audit software', 'audit workflow', 'workpapers', 'paperless audit', 'ISA', 'ISQM', 'ISO 27001', 'trial balance mapping', 'journal entry testing', 'audit sampling', 'materiality', 'e-signature', 'client portal', 'accounting firms'],
  'compliancebox': ['AML software', 'customer due diligence', 'KYC', 'KYB', 'CDD', 'enhanced due diligence', 'PEP screening', 'sanctions screening', 'ongoing monitoring', 'risk assessment', 'beneficial ownership', 'compliance software', 'RegTech', 'MERN stack'],
  'glukoin-web': ['diabetes management', 'health records', 'lab reports', 'patient portal', 'healthcare SaaS', 'real-time updates', 'WebRTC', 'health community'],
  'glukoin-mobile': ['diabetes tracking', 'glucose monitoring', 'lab report tracking', 'health app', 'mHealth', 'React Native', 'iOS', 'Android'],
  'glims': ['LIMS', 'laboratory software', 'lab billing', 'lab workflow', 'multi-branch', 'revenue reports', 'role-based access'],
  '121event': ['event management', 'conference booking', 'QR ticketing', 'ticket validation', 'attendance report', 'mobile app', 'React Native'],
  'course-tracker': ['course tracking', 'student progress', 'free learning app', 'e-learning', 'rural education', 'B2B payments', 'Stripe', 'React Native', 'J2EE'],
  'edi': ['API gateway', 'developer portal', 'API subscriptions', 'API usage analytics', 'financial data', 'fintech', 'admin portal'],
  'strakin': ['corporate website', 'company portfolio', 'responsive web design', 'brand design', 'front-end development']
};
PROJECT_CATALOG.forEach(function (p) { p.keywords = PROJECT_KEYWORDS[p.id] || []; });

/* Path of the right-sized WebP copy of an image, made by tools/build.mjs (widths: 480, 960, and 2000 for screens). */
function webImage(src, width) {
  return 'assets/images/web/' + src.replace(/^(2019\/img|assets\/images)\/(projects\/)?/, '').replace(/\.\w+$/, '').replace(/[^\w-]+|_/g, '-').toLowerCase() + '-' + width + '.webp';
}

/* Technology logos: 'svg' = file in 2019/img/brands, 'logo' = file in assets/images/brands.
 * 'ink' marks a black logo, which both views turn white on a dark background. */
var TECH_META = {
  'React Native': { svg: 'react-native' }, 'React': { logo: 'react' }, 'Redux': { logo: 'redux' }, 'Angular': { svg: 'angular' }, 'TypeScript': { logo: 'typescript' },
  'JavaScript': { svg: 'javascript' }, 'Ant Design': { logo: 'ant-design' }, 'EJS': { logo: 'ejs' }, 'Handlebars': { logo: 'handlebars' }, 'jQuery': { svg: 'jquery' },
  'HTML5': { svg: 'html' }, 'CSS3': { svg: 'css' }, 'Sass': { logo: 'sass' }, 'Bootstrap': { svg: 'bootstrap' },
  'Node.js': { svg: 'nodejs' }, 'Express': { logo: 'express', ink: true }, 'Java': { svg: 'java' }, 'J2EE': { svg: 'java' }, 'Spring Boot': { logo: 'spring-boot' }, 'WebRTC': { svg: 'webrtc' },
  'MySQL': { svg: 'mysql' }, 'MongoDB': { svg: 'mongodb' }, 'Redis': { svg: 'redis' }, 'MariaDB Galera Cluster': { logo: 'mariadb' },
  'AWS': { svg: 'aws' }, 'Amazon EC2': { logo: 'amazon-ec2' }, 'Amazon S3': { logo: 'amazon-s3' }, 'CloudFront': { logo: 'cloudfront' }, 'Amazon ECS': { logo: 'amazon-ecs' },
  'Elastic Load Balancing': { logo: 'elastic-load-balancing' }, 'Route 53': { logo: 'route-53' }, 'CloudWatch': { logo: 'cloudwatch' }, 'Amazon SES': { logo: 'amazon-ses' },
  'Docker': { svg: 'docker' }, 'Kubernetes': { svg: 'kubernets' }, 'Google Cloud': { svg: 'google-cloud' }, 'Compute Engine': { svg: 'google-cloud' }, 'App Engine': { svg: 'google-cloud' },
  'DigitalOcean': { svg: 'digitalocean' }, 'HAProxy': { logo: 'haproxy' }, 'Tyk': { logo: 'tyk' },
  'PayPal': { logo: 'paypal' }, 'Stripe': { logo: 'stripe' }, 'Intercom': { logo: 'intercom', ink: true }, 'Google Drive': { logo: 'google-drive' }, 'Dropbox': { logo: 'dropbox' },
  'Sketch': { svg: 'sketch' }, 'Photoshop': { svg: 'photoshop' }, 'Adobe XD': { svg: 'xd' }, 'Zeplin': { logo: 'zeplin' }, 'Illustrator': { svg: 'illustrator' }, 'After Effects': { svg: 'after-effects' },
  'Git': { logo: 'git' }, 'GitHub': { logo: 'github', ink: true }, 'npm': { logo: 'npm' }, 'Postman': { logo: 'postman' }, 'VS Code': { logo: 'vs-code' }, 'Sublime Text': { logo: 'sublime-text' },
  'Sourcetree': { logo: 'sourcetree' }, 'Angular CLI': { svg: 'angular' }, 'Xcode': { logo: 'xcode' }, 'Android Studio': { logo: 'android-studio' },
  'Slack': { logo: 'slack' }, 'Trello': { logo: 'trello' }, 'Google Workspace': { logo: 'google-workspace' }, 'Gmail': { logo: 'gmail' }
};

/* Path of a technology's logo from the site root, or '' when it has none. */
function techLogo(name) {
  var m = TECH_META[name] || {};
  return m.logo ? 'assets/images/brands/' + m.logo + '.svg' : m.svg ? '2019/img/brands/' + m.svg + '.svg' : '';
}
