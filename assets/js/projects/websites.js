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
    ['Responsive layout', 'Built to work across screen sizes.', 'responsive'],
    ['Services and clients', 'What the company does and who it works with, a click away from the home page.', 'community|Strakin'],
    ['Project pages', 'Every project has its own page with its category, status and description.', 'report|Project']
  ],
  responsibilities: ['Design and front-end development'],
  engineering: [
    'Responsive layout on Bootstrap',
    'Graphics produced in Photoshop and Illustrator',
    'One repeatable page structure for every project in the portfolio',
    'Type, colour and illustration shared across every page to carry the brand',
    'HTML5, CSS3 and JavaScript, with no application framework to load',
    'Design and development handled together, from first layout to release'
  ],
  stack: {
    Frontend: ['HTML5', 'CSS3', 'Bootstrap', 'JavaScript'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin', 'Illustrator'],
    Tools: ['Git', 'VS Code']
  },
  link: 'http://strakin.com', linkLabel: 'Visit strakin.com',
  cover: '2019/img/projects/strakin/home.png',
  images: ['home.png', 'about.png', 'project.png'].map(function (f) { return '2019/img/projects/strakin/' + f; })
});
