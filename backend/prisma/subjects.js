import { EXTRA_SUBJECTS } from './onboardingConfigData.js'

/**
 * Subject seed data derived from the backend SUBJECTS constant.
 * Categories match the design document.
 */
export const SUBJECT_SEEDS = [
  { name: 'Mathematics',        category: 'School Subjects',       description: 'Arithmetic, algebra, calculus, statistics and more.' },
  { name: 'Physics',            category: 'School Subjects',       description: 'Mechanics, electromagnetism, thermodynamics and beyond.' },
  { name: 'Chemistry',          category: 'School Subjects',       description: 'Organic, inorganic, and physical chemistry.' },
  { name: 'Biology',            category: 'School Subjects',       description: 'Cell biology, genetics, ecology and human physiology.' },
  { name: 'English',            category: 'School Subjects',       description: 'Reading, writing, grammar and literature.' },
  { name: 'Programming',        category: 'Technology',            description: 'Software development, algorithms and data structures.' },
  { name: 'AI & Technology',    category: 'Technology',            description: 'Machine learning, AI tools and emerging technology.' },
  { name: 'University Course',  category: 'University & Exams',    description: 'Undergraduate and postgraduate coursework support.' },
  { name: 'Exam Preparation',   category: 'University & Exams',    description: 'IELTS, SAT, HSC, A-Levels and other high-stakes exams.' },
  { name: 'Other',              category: 'Other',                 description: 'Any subject not listed above.' },
  ...EXTRA_SUBJECTS,
];

