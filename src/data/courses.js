export const courseCategories = [
  'Computer Science',
  'Data Science and AI',
  'Business and Management',
  'Digital Marketing',
  'Design',
  'Communication and Personal Development',
]

const categoryImages = {
  'Computer Science': 'photo-1516321318423-f06f85e504b3',
  'Data Science and AI': 'photo-1551288049-bebda4e38f71',
  'Business and Management': 'photo-1460925895917-afdab827c52f',
  'Digital Marketing': 'photo-1432888622747-4eb9a8efeb07',
  Design: 'photo-1561070791-2526d30994b5',
  'Communication and Personal Development': 'photo-1521737711867-e3b97375f902',
}

function createCourse(slug, title, category, level, description, photo = categoryImages[category]) {
  return {
    slug,
    title,
    category,
    level,
    description,
    type: 'Course',
    image: `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=720&q=82`,
  }
}

export const courses = [
  createCourse('python-programming', 'Python Programming', 'Computer Science', 'Beginner', 'Build a strong foundation in Python, from readable syntax to small, useful programs.', 'photo-1526379095098-d400fd0bf935'),
  createCourse('java-programming', 'Java Programming', 'Computer Science', 'Beginner', 'Learn object-oriented Java and create dependable applications step by step.', 'photo-1517694712202-14dd9538aa97'),
  createCourse('c-programming', 'C Programming', 'Computer Science', 'Beginner', 'Understand core programming concepts and memory-aware problem solving with C.', 'photo-1516321318423-f06f85e504b3'),
  createCourse('cpp-programming', 'C++ Programming', 'Computer Science', 'Intermediate', 'Apply modern C++ fundamentals to efficient, structured software.', 'photo-1517694712202-14dd9538aa97'),
  createCourse('web-development', 'Web Development', 'Computer Science', 'Beginner', 'Create responsive websites with HTML, CSS, JavaScript, and accessible design.', 'photo-1498050108023-c5249f4df085'),
  createCourse('full-stack-development', 'Full Stack Development', 'Computer Science', 'Intermediate', 'Connect polished front ends to robust APIs and data-driven applications.', 'photo-1519389950473-47ba0277781c'),
  createCourse('cloud-computing', 'Cloud Computing', 'Computer Science', 'Intermediate', 'Explore cloud infrastructure, deployment patterns, and resilient services.', 'photo-1451187580459-43490279c0fa'),
  createCourse('cybersecurity', 'Cybersecurity', 'Computer Science', 'Intermediate', 'Learn practical security principles for safer systems and responsible teams.', 'photo-1563013544-824ae1b704d3'),
  createCourse('database-management', 'Database Management', 'Computer Science', 'Beginner', 'Model, query, and maintain relational databases for real applications.', 'photo-1544383835-bda2bc66a55d'),
  createCourse('software-engineering', 'Software Engineering', 'Computer Science', 'Intermediate', 'Build maintainable software with testing, collaboration, and sound design choices.', 'photo-1516321318423-f06f85e504b3'),
  createCourse('mobile-app-development', 'Mobile App Development', 'Computer Science', 'Intermediate', 'Plan and build thoughtful mobile experiences for everyday users.', 'photo-1498050108023-c5249f4df085'),
  createCourse('operating-systems', 'Operating Systems', 'Computer Science', 'Intermediate', 'Discover how processes, memory, and file systems support modern computing.', 'photo-1518770660439-4636190af475'),
  createCourse('computer-networks', 'Computer Networks', 'Computer Science', 'Intermediate', 'Follow data across networks and understand the protocols connecting devices.', 'photo-1558494949-ef010cbdcc31'),
  createCourse('data-analytics', 'Data Analytics', 'Data Science and AI', 'Beginner', 'Turn everyday datasets into clear findings using analytical methods and tools.', 'photo-1551288049-bebda4e38f71'),
  createCourse('machine-learning', 'Machine Learning', 'Data Science and AI', 'Intermediate', 'Train and evaluate useful models while learning the ideas behind them.', 'photo-1485827404703-89b55fcc595e'),
  createCourse('artificial-intelligence', 'Artificial Intelligence', 'Data Science and AI', 'Intermediate', 'Explore modern AI concepts and responsible ways to apply them.', 'photo-1677442136019-21780ecad995'),
  createCourse('deep-learning', 'Deep Learning', 'Data Science and AI', 'Advanced', 'Understand neural networks and build a foundation for advanced AI projects.', 'photo-1620712943543-bcc4688e7485'),
  createCourse('data-visualization', 'Data Visualization', 'Data Science and AI', 'Beginner', 'Choose effective visuals and communicate data insights with clarity.', 'photo-1551288049-bebda4e38f71'),
  createCourse('sql-data-analysis', 'SQL for Data Analysis', 'Data Science and AI', 'Beginner', 'Ask better questions of your data with practical SQL queries and reporting.', 'photo-1544383835-bda2bc66a55d'),
  createCourse('business-management', 'Business Management', 'Business and Management', 'Beginner', 'Build the foundations of planning, operations, and thoughtful decision-making.', 'photo-1460925895917-afdab827c52f'),
  createCourse('project-management', 'Project Management', 'Business and Management', 'Beginner', 'Guide projects from a clear brief through delivery, learning, and reflection.', 'photo-1454165804606-c3d57bc86b40'),
  createCourse('human-resource-management', 'Human Resource Management', 'Business and Management', 'Intermediate', 'Support people at work through practical, people-centred HR foundations.', 'photo-1521737711867-e3b97375f902'),
  createCourse('finance-fundamentals', 'Finance Fundamentals', 'Business and Management', 'Beginner', 'Get comfortable with budgets, financial statements, and everyday business finance.', 'photo-1460925895917-afdab827c52f'),
  createCourse('entrepreneurship', 'Entrepreneurship', 'Business and Management', 'Beginner', 'Shape an early idea into a customer-focused, testable business opportunity.', 'photo-1556761175-b413da4baf72'),
  createCourse('seo-fundamentals', 'SEO Fundamentals', 'Digital Marketing', 'Beginner', 'Help the right people find your content with practical search optimisation.', 'photo-1432888622747-4eb9a8efeb07'),
  createCourse('social-media-marketing', 'Social Media Marketing', 'Digital Marketing', 'Beginner', 'Plan useful social content and build an engaged, authentic online community.', 'photo-1611162617474-5b21e879e113'),
  createCourse('content-marketing', 'Content Marketing', 'Digital Marketing', 'Beginner', 'Create a consistent content strategy that earns attention and builds trust.', 'photo-1455390582262-044cdead277a'),
  createCourse('digital-advertising', 'Digital Advertising', 'Digital Marketing', 'Intermediate', 'Plan, measure, and improve digital campaigns with purposeful experimentation.', 'photo-1460925895917-afdab827c52f'),
  createCourse('ui-ux-design', 'UI/UX Design', 'Design', 'Beginner', 'Research, prototype, and refine digital products around real user needs.', 'photo-1586717791821-3f44a563fa4c'),
  createCourse('graphic-design', 'Graphic Design', 'Design', 'Beginner', 'Use layout, colour, and typography to create clear visual communication.', 'photo-1541701494587-cb58502866ab'),
  createCourse('web-design', 'Web Design', 'Design', 'Beginner', 'Design inviting, responsive web pages with accessible visual systems.', 'photo-1547658719-da2b51169166'),
  createCourse('communication-skills', 'Communication Skills', 'Communication and Personal Development', 'Beginner', 'Listen actively and share ideas with clarity in everyday work and learning.', 'photo-1521737711867-e3b97375f902'),
  createCourse('leadership', 'Leadership', 'Communication and Personal Development', 'Intermediate', 'Develop the habits that help teams find direction and do thoughtful work.', 'photo-1552664730-d307ca884978'),
  createCourse('teamwork', 'Teamwork', 'Communication and Personal Development', 'Beginner', 'Build trust, navigate collaboration, and make progress together.', 'photo-1528605248644-14dd04022da1'),
  createCourse('professional-development', 'Professional Development', 'Communication and Personal Development', 'Beginner', 'Set meaningful goals and build sustainable habits for your next chapter.', 'photo-1521737711867-e3b97375f902'),
]

export const specializations = [
  {
    slug: 'full-stack-development-specialization',
    title: 'Full Stack Development Specialization',
    category: 'Computer Science',
    description: 'Move from web foundations to complete applications with a clear, project-led sequence.',
    courseSlugs: ['web-development', 'software-engineering', 'database-management', 'full-stack-development'],
  },
  {
    slug: 'data-science-specialization',
    title: 'Data Science Specialization',
    category: 'Data Science and AI',
    description: 'Build practical data fluency, from SQL and analytics through communicating insights.',
    courseSlugs: ['sql-data-analysis', 'data-analytics', 'machine-learning', 'data-visualization'],
  },
  {
    slug: 'artificial-intelligence-specialization',
    title: 'Artificial Intelligence Specialization',
    category: 'Data Science and AI',
    description: 'Follow a thoughtful sequence from AI fundamentals to modern neural networks.',
    courseSlugs: ['python-programming', 'artificial-intelligence', 'machine-learning', 'deep-learning'],
  },
  {
    slug: 'cloud-computing-specialization',
    title: 'Cloud Computing Specialization',
    category: 'Computer Science',
    description: 'Understand the foundations behind deploying and operating services in the cloud.',
    courseSlugs: ['computer-networks', 'operating-systems', 'cloud-computing', 'software-engineering'],
  },
  {
    slug: 'cybersecurity-specialization',
    title: 'Cybersecurity Specialization',
    category: 'Computer Science',
    description: 'Learn core networking and system concepts before applying security practices.',
    courseSlugs: ['computer-networks', 'operating-systems', 'database-management', 'cybersecurity'],
  },
  {
    slug: 'digital-marketing-specialization',
    title: 'Digital Marketing Specialization',
    category: 'Digital Marketing',
    description: 'Create a connected marketing toolkit, from useful content to measurable campaigns.',
    courseSlugs: ['content-marketing', 'seo-fundamentals', 'social-media-marketing', 'digital-advertising'],
  },
]

export function getCourseBySlug(slug) {
  return courses.find((course) => course.slug === slug)
}

export function getSpecializationCourses(specialization) {
  return specialization.courseSlugs.map(getCourseBySlug).filter(Boolean)
}
