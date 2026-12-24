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
    ['Instant attendance report', 'Scan on entry and get attendance reports straight away.', 'sampling|Registered guests|Checked in|most'],
    ['Ticket types and sales', 'Compare standard, gold and silver passes, and online with offline sales.', 'chart|Std,Gold,Silver,Online,Offline,All'],
    ['Event agenda', 'Sessions and speakers for every day of the event, hour by hour.', 'checklist|Day 1|Inauguration,Opening speech,Panel discussion,Close']
  ],
  responsibilities: ['Requirements gathering', 'Design and development of the React Native application', 'Managed releases on Google Play and the App Store'],
  engineering: [
    'Single React Native codebase for iOS and Android',
    'On-device QR scanning for fast ticket validation at the door',
    'Live ticket status that follows each guest from booking to check-in',
    'Attendance report produced straight from the door scans',
    'Booking totals split by ticket type, and by online or offline sale',
    'Booking, scanning, agenda and feedback together in one tabbed layout',
    'Built with Xcode and Android Studio, and released on both stores',
    'UI assets created in Adobe Illustrator'
  ],
  stack: {
    Mobile: ['React Native', 'JavaScript'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin', 'Illustrator'],
    Tools: ['Xcode', 'Android Studio', 'Git', 'npm', 'VS Code']
  },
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
    ['Admin portal', 'The client manages developer subscriptions from one place.', 'roles|Developer,Support,Admin|Usage,Plans,Users'],
    ['API keys', 'Developers request and manage their own keys, and the client approves each request.', 'stages|Requested,Approved,In use'],
    ['Policies and entitlements', 'Decide which data products each subscription can reach.', 'mapping|Plans|Basic,Standard,Full|Products|Pricing,Reference,All data'],
    ['API catalogue and guides', 'Browse the data products, read the getting-started guide and see the full API list.', 'library|Getting started,API list,Products|API catalogue']
  ],
  responsibilities: ['Full-stack development', 'Delivered from scratch to deployment'],
  engineering: [
    'Tyk API gateway in front of the data products',
    'Containerised with Docker and orchestrated on Kubernetes on Google Cloud',
    'Java and Spring Boot services alongside the Node.js server',
    'Express server with Handlebars pages and MongoDB for storage',
    'API key requests reviewed and approved in the admin portal',
    'Access policies that decide what each subscription can reach',
    'Usage insight by product, exchange and format, over any date range',
    'Successful and failed calls charted side by side for developers',
    'Getting-started guide and API list built into the portal as documentation'
  ],
  stack: {
    Frontend: ['Handlebars', 'jQuery', 'JavaScript', 'HTML5', 'CSS3', 'Bootstrap'],
    Backend: ['Node.js', 'Express', 'Java', 'Spring Boot'],
    Data: ['MongoDB'],
    Infrastructure: ['Tyk', 'Docker', 'Kubernetes', 'Google Cloud'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin', 'Illustrator', 'After Effects'],
    Tools: ['Git', 'npm', 'Postman', 'VS Code']
  },
  link: 'https://developer.exchange-data.com/', linkLabel: 'Visit developer portal',
  cover: '2019/img/projects/edi/demo.jpg',
  images: ['home.png', 'dashboard.png', 'stats_user.png', 'stats_admin.png'].map(function (f) { return '2019/img/projects/edi/' + f; })
});
