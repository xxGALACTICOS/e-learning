import { Course } from '../courses/models/course.model';
import { Section } from '../courses/models/course-section.model';
import { Lecture } from '../lectures/models/lecture.model';
import { LessonItem } from '../lessons/models/lesson.model';
import { GradeRow, ProfileTabItem } from '../profile/models/profile.model';

export interface Stat {
  value: number;
  label: string;
}

export interface Instructor {
  username: string;
  name: string;
  image: string;
  bio: string;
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

const DEMO_VIDEO_ID = 'bka20Q9TN6M';

function buildItems(lectureId: string, title: string): LessonItem[] {
  return [
    { id: `${lectureId}-lesson-0`, type: 'video', title, duration: 10, videoId: DEMO_VIDEO_ID },
    {
      id: `${lectureId}-lesson-1`,
      type: 'video',
      title: `${title} — worked examples`,
      duration: 13,
      videoId: DEMO_VIDEO_ID,
    },
    {
      id: `${lectureId}-lesson-2`,
      type: 'video',
      title: `${title} — guided practice`,
      duration: 16,
      videoId: DEMO_VIDEO_ID,
    },
    {
      id: `${lectureId}-lesson-3`,
      type: 'quiz',
      title: `Quiz on ${title}`,
      duration: 24,
      videoId: DEMO_VIDEO_ID,
    },
  ];
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

function buildSections(courseId: string, lessons: string[]): Section[] {
  const half = Math.ceil(lessons.length / 2);

  const createLecture = (title: string, index: number): Lecture => {
    const id = `${courseId}-lecture-${index}`;
    const items = buildItems(id, title);
    const totalMinutes = items.reduce((total, item) => total + item.duration, 0);

    return {
      id,
      title,
      description: `A complete walkthrough of ${title.toLowerCase()} with clear explanations, worked examples, and practice questions.`,
      publishedAt: 'Friday, December 04, 2026',
      duration: formatDuration(totalMinutes),
      price: index % 4 === 3 ? null : 80,
      items,
    };
  };

  return [
    {
      id: `${courseId}-term-1`,
      title: 'Term One',
      lectures: lessons.slice(0, half).map(createLecture),
    },
    {
      id: `${courseId}-term-2`,
      title: 'Term Two',
      lectures: lessons.slice(half).map((title, index) => createLecture(title, index + half)),
    },
  ];
}

export const MOCK_COURSES: Course[] = [
  {
    id: '1',
    image:
      'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85',
    title: 'Mathematics',
    instructor: 'Ahmed Mohamed',
    year: '3rd Secondary',
    description:
      'Build your understanding of key mathematics concepts through clear lessons and guided practice.',
    subject: 'Mathematics',
    isPurchased: false,
    sections: buildSections('1', [
      'Algebraic foundations',
      'Functions and graphs',
      'Trigonometric identities',
      'Differentiation',
      'Applications and problem solving',
      'Practice and review',
    ]),
  },
  {
    id: '2',
    image:
      'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=85',
    title: 'Physics',
    instructor: 'Mohamed Ali',
    year: '2nd Secondary',
    description:
      'Explore essential physics principles and learn to apply them through worked examples and practice.',
    subject: 'Physics',
    isPurchased: false,
    sections: buildSections('2', [
      'Motion and forces',
      'Work, energy, and power',
      'Momentum',
      'Circular motion',
      'Waves and applications',
      'Practice and review',
    ]),
  },
  {
    id: '3',
    image: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
    title: '(Online) English - Eazy Englizy',
    instructor: 'Mr Ibrahim Farid',
    year: '3rd Secondary',
    description:
      'Strengthen your English skills with focused lessons in grammar, reading, writing, and communication.',
    subject: 'English',
    isPurchased: false,
    sections: buildSections('3', [
      'Grammar essentials',
      'Vocabulary building',
      'Reading strategies',
      'Listening practice',
      'Writing with confidence',
      'Speaking practice',
    ]),
  },
  {
    id: '4',
    image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
    title: 'Chemistry',
    instructor: 'Sara Hassan',
    year: '1st Secondary',
    description:
      'Learn core chemistry topics with straightforward explanations, examples, and revision exercises.',
    subject: 'Chemistry',
    isPurchased: false,
    sections: buildSections('4', [
      'Atomic structure',
      'Periodic trends',
      'Chemical bonding',
      'Chemical reactions',
      'Moles and calculations',
      'Practice and review',
    ]),
  },
];

export const INSTRUCTORS: Instructor[] = [
  {
    username: 'dr-maya-hassan',
    name: 'Dr. Maya Hassan',
    image:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85',
    bio: 'A passionate educator specializing in mathematics and science, with a proven ability to make complex concepts clear and engaging.',
  },
  {
    username: 'omar-khalil',
    name: 'Omar Khalil',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=720&q=85',
    bio: 'An experienced science instructor dedicated to helping students build strong foundations and confidence in physics.',
  },
  {
    username: 'lina-youssef',
    name: 'Lina Youssef',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=720&q=85',
    bio: 'An enthusiastic language teacher who creates practical, interactive lessons that help every student communicate with confidence.',
  },
  {
    username: 'adam-nassar',
    name: 'Adam Nassar',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    bio: 'A skilled secondary-school instructor focused on clear explanations, consistent practice, and measurable progress.',
  },
  {
    username: 'sara-mansour',
    name: 'Sara Mansour',
    image:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=720&q=85',
    bio: 'A dedicated teacher with a student-centered approach who inspires curiosity and supports independent learning.',
  },
  {
    username: 'karim-adel',
    name: 'Karim Adel',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=720&q=85',
    bio: 'An experienced instructor committed to simplifying difficult topics and preparing students for academic success.',
  },
  {
    username: 'adssasam-nassar',
    name: 'Adssasam Nassar',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    bio: 'A committed educator who combines structured teaching with engaging examples and personalized support.',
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
  '1st Prep',
  '2nd Prep',
  '3rd Prep',
  '1st Secondary',
  '2nd Secondary',
  '3rd Secondary',
];
