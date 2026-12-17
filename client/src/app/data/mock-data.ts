import { GradeRow, ProfileTabItem } from '../profile/models/profile.model';
import type { InstructorSubject } from '../instructors/models/instructor.model';
import { StudioGrade } from '../instructor-portal/models/instructor-portal.model';

export interface Stat {
  value: number;
  label: string;
}

export interface Instructor {
  id?: string | number;
  username: string;
  name: string;
  image: string;
  bio: string;
  subject: InstructorSubject;
}

export interface InstructorDetailGroup {
  title: string;
  badges: string[];
}

export interface InstructorCourse {
  id: string | number;
  image: string;
  title: string;
  instructor: string;
  year: string;
}

export interface EnrolledCourse {
  id: string;
  completedLessons: number;
  grade: number;
}

// Stands in for the access codes endpoint until the backend is connected.
export interface AccessCode {
  code: string;
  courseId: string;
}

export const ACCESS_CODES: AccessCode[] = [
  { code: 'MATH-2026', courseId: '1' },
  { code: 'PHYS-2026', courseId: '2' },
  { code: 'ENG-2026', courseId: '3' },
  { code: 'CHEM-2026', courseId: '4' },
];

export const INSTRUCTORS: Instructor[] = [
  {
    username: 'dr-maya-hassan',
    name: 'Dr. Maya Hassan',
    image:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85',
    bio: 'A passionate educator specializing in mathematics and science, with a proven ability to make complex concepts clear and engaging.',
    subject: 'math',
  },
  {
    username: 'omar-khalil',
    name: 'Omar Khalil',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=720&q=85',
    bio: 'An experienced science instructor dedicated to helping students build strong foundations and confidence in physics.',
    subject: 'science',
  },
  {
    username: 'lina-youssef',
    name: 'Lina Youssef',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=720&q=85',
    bio: 'An enthusiastic language teacher who creates practical, interactive lessons that help every student communicate with confidence.',
    subject: 'english',
  },
  {
    username: 'adam-nassar',
    name: 'Adam Nassar',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    bio: 'A skilled secondary-school instructor focused on clear explanations, consistent practice, and measurable progress.',
    subject: 'history',
  },
  {
    username: 'sara-mansour',
    name: 'Sara Mansour',
    image:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=720&q=85',
    bio: 'A dedicated teacher with a student-centered approach who inspires curiosity and supports independent learning.',
    subject: 'arabic',
  },
  {
    username: 'karim-adel',
    name: 'Karim Adel',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=720&q=85',
    bio: 'An experienced instructor committed to simplifying difficult topics and preparing students for academic success.',
    subject: 'math',
  },
  {
    username: 'adssasam-nassar',
    name: 'Adssasam Nassar',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    bio: 'A committed educator who combines structured teaching with engaging examples and personalized support.',
    subject: 'science',
  },
];

export const INSTRUCTOR_PAGE_COURSES: InstructorCourse[] = [
  {
    id: 1,
    image:
      'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=85',
    title: 'Mathematics',
    instructor: 'Ahmed Mohamed',
    year: '3rd Secondary',
  },
  {
    id: 2,
    image:
      'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=800&q=85',
    title: 'Physics',
    instructor: 'Mohamed Ali',
    year: '2nd Secondary',
  },
  {
    id: 3,
    image: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
    title: '(Online) English - Eazy Englizy',
    instructor: 'Mr Ibrahim Farid',
    year: '3rd Secondary',
  },
  {
    id: 4,
    image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
    title: 'Chemistry',
    instructor: 'Sara Hassan',
    year: '1st Secondary',
  },
  {
    id: 5,
    image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
    title: 'Chemistry',
    instructor: 'Sara Hassan',
    year: '1st Secondary',
  },
];

export const INSTRUCTOR_DETAILS: InstructorDetailGroup[] = [
  {
    title: 'Educational Types',
    badges: ['Egyptian Baccalaureate', 'Thanaweya Amma'],
  },
  {
    title: 'Academic Years',
    badges: ['First Secondary', 'Second Secondary', 'Third Secondary'],
  },
  {
    title: 'Languages',
    badges: ['Arabic', 'English', 'French'],
  },
  {
    title: 'Sections',
    badges: ['Mathematics', 'Physics', 'Chemistry'],
  },
];

export const STATS: Stat[] = [
  { value: 25000, label: 'Enrolled Students' },
  { value: 1200, label: 'Expert Instructors' },
  { value: 350, label: 'Live Classrooms' },
];

// Demo data until the progress and grading endpoints are available.
export const ENROLLED_COURSES: EnrolledCourse[] = [
  { id: '1', completedLessons: 17, grade: 88 },
  { id: '2', completedLessons: 9, grade: 76 },
  { id: '3', completedLessons: 24, grade: 94 },
];

export const GRADE_ROWS: Omit<GradeRow, 'percent'>[] = [
  {
    id: 'math-quiz',
    course: 'Mathematics',
    assessment: 'Algebra quiz',
    score: 18,
    max: 20,
    date: 'Nov 12, 2026',
  },
  {
    id: 'math-midterm',
    course: 'Mathematics',
    assessment: 'Midterm exam',
    score: 44,
    max: 50,
    date: 'Nov 28, 2026',
  },
  {
    id: 'physics-quiz',
    course: 'Physics',
    assessment: 'Motion quiz',
    score: 15,
    max: 20,
    date: 'Nov 18, 2026',
  },
  {
    id: 'physics-lab',
    course: 'Physics',
    assessment: 'Forces lab report',
    score: 8,
    max: 20,
    date: 'Dec 02, 2026',
  },
  {
    id: 'english-essay',
    course: 'English',
    assessment: 'Writing essay',
    score: 28,
    max: 30,
    date: 'Nov 22, 2026',
  },
  {
    id: 'english-final',
    course: 'English',
    assessment: 'Final exam',
    score: 46,
    max: 50,
    date: 'Dec 05, 2026',
  },
];

export const PROFILE_TABS: ProfileTabItem[] = [
  { id: 'progress', label: 'Progress', icon: 'heroChartBarMicro' },
  { id: 'grades', label: 'Gradings', icon: 'heroAcademicCapMicro' },
  { id: 'personal', label: 'Personal Information', icon: 'heroUserMicro' },
];

export const ACADEMIC_YEARS: string[] = [
  '3rd Primary',
  '4th Primary',
  '5th Primary',
  '6th Primary',
  '1st Prep',
  '2nd Prep',
  '3rd Prep',
  '1st Secondary',
  '2nd Secondary',
  '3rd Secondary',
];

export const COURSE_TERMS: string[] = ['Term One', 'Term Two', 'Final Revision'];

export const STUDIO_GRADES: StudioGrade[] = [
  {
    id: 'prep-1',
    code: 'PREP-01',
    label: '1st Prep',
    stage: 'Preparatory',
    description:
      'Foundational mathematics, rational numbers, algebraic expressions, and core science.',
    icon: 'heroCalculatorMicro',
    accentColor: 'blue',
  },
  {
    id: 'prep-2',
    code: 'PREP-02',
    label: '2nd Prep',
    stage: 'Preparatory',
    description:
      'Factorization, real numbers, similarity theorems, and intermediate geometric proofs.',
    icon: 'heroAcademicCapMicro',
    accentColor: 'indigo',
  },
  {
    id: 'prep-3',
    code: 'PREP-03',
    label: '3rd Prep',
    stage: 'Preparatory',
    description:
      'Preparatory certificate curriculum covering algebra, trigonometry, and circle geometry.',
    icon: 'heroTrophyMicro',
    featuredBadge: 'Prep Certificate',
    accentColor: 'emerald',
  },
  {
    id: 'sec-1',
    code: 'SEC-01',
    label: '1st Secondary',
    stage: 'Secondary',
    description:
      'Matrices, analytic geometry, vectors, chemical bonding, and higher-order problem solving.',
    icon: 'heroBeakerMicro',
    accentColor: 'blue',
  },
  {
    id: 'sec-2',
    code: 'SEC-02',
    label: '2nd Secondary',
    stage: 'Secondary',
    description:
      'Motion, mechanics, work & energy, calculus foundations, and structured lab revisions.',
    icon: 'heroBoltMicro',
    accentColor: 'indigo',
  },
  {
    id: 'sec-3',
    code: 'SEC-03',
    label: '3rd Secondary',
    stage: 'Secondary',
    description:
      'Thanaweya Amma flagship tracks, intensive exam camps, and full mock assessment banks.',
    icon: 'heroSparklesMicro',
    featuredBadge: 'Thanaweya Amma',
    accentColor: 'amber',
  },
];

export const COURSE_COVER_PRESETS: { label: string; url: string }[] = [
  {
    label: 'Mathematics chalkboard',
    url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Physics & mechanics',
    url: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'English classroom',
    url: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
  },
  {
    label: 'Chemistry lab',
    url: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
  },
];
