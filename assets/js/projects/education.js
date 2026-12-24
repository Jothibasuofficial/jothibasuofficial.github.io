/* Projects: education. */
PROJECT_CATALOG.push({
  id: 'course-tracker', name: 'Course Tracker', kind: 'Mobile', color: '#F95A57', mobile: true,
  category: 'Learning & Progress Tracking', domain: 'Education', platform: 'React Native app',
  role: 'Designer & React Native Developer',
  tagline: 'Free learning for students who can’t afford to study further',
  summary: 'A free app for students from humble village backgrounds who have finished school and have no financial support to study further. Built for Freshworks through Spinsoft, it lets students pick courses, track their learning and share their progress. Partner organisations get their own logins to follow how their students are doing, with a payment module for business customers.',
  features: [
    ['Pick your courses', 'Browse subjects such as Programming Fundamentals, Core Java and Design Patterns, and choose what to learn.', 'courses|Fundamentals,Core Java,Patterns,Streams'],
    ['Track your learning', 'Every course shows how far you have come and what is left.', 'progress|Programming|Datatypes,Input / Output,Variables'],
    ['Modules and topics', 'Each course is split into modules, with the number of topics shown before you start.', 'checklist|15 modules|Datatypes,Input / Output,Variables,Operators'],
    ['Share your progress', 'Students can share how they are doing with the people who support them.', 'share|Mentor,Family'],
    ['Partner logins', 'Organisations sign in to their own space, separate from the student app.', 'roles|Student,Partner,Admin|Courses,Students,Billing'],
    ['Follow every student', 'Partners see the progress of their students in one place.', 'dashboard|Students,Courses,Completed,To follow up'],
    ['B2B payments', 'A Stripe payment module handles business customers, while the app stays free for students.', 'invoice|Partner plan|Students,Courses,Support|Paid']
  ],
  responsibilities: ['Complete design, from the first screens to the store graphics', 'React Native development', 'Production releases'],
  engineering: [
    'React Native app taken from design to production releases',
    'Payment integration for B2B customers, built on Stripe',
    'J2EE back end behind the app',
    'Separate logins for students and for partner organisations',
    'Partner view that gives insight into the progress of each student',
    'Courses broken into modules and topics, each with its own count',
    'Progress sharing built into the app',
    'Free for students, with everything for business customers kept in its own module',
    'Screens designed in Sketch, Photoshop and Adobe XD, and specified in Zeplin'
  ],
  stack: {
    Mobile: ['React Native', 'JavaScript'],
    Backend: ['J2EE'],
    Services: ['Stripe'],
    Design: ['Sketch', 'Photoshop', 'Adobe XD', 'Zeplin'],
    Tools: ['Android Studio', 'Git', 'npm', 'VS Code']
  },
  cover: 'assets/images/projects/course-tracker/demo.jpg',
  images: ['courses.png', 'course-details.png'].map(function (f) { return 'assets/images/projects/course-tracker/' + f; })
});
