import { Course } from '../courses/models/course.model';
import { Section } from '../courses/models/course-section.model';
import { Lecture } from '../lectures/models/lecture.model';
import { LessonItem } from '../lessons/models/lesson.model';
import { HomeworkSubmission } from '../lessons/models/homework.model';
import { GradeRow, ProfileTabItem } from '../profile/models/profile.model';
import type { InstructorSubject } from '../instructors/models/instructor.model';
import {
  InstructorAssessment,
  StudentCourseProgress,
  StudentSubmission,
  StudioGrade,
} from '../instructor-portal/models/instructor-portal.model';

export interface Stat {
  value: number;
  label: string;
}

export interface Instructor {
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
    if (courseId === '1' && index === 0) {
      items.push({
        id: `${id}-homework-0`,
        type: 'homework',
        title: 'Algebra practice set',
        duration: 1,
        instructions:
          'Solve every exercise on the attached worksheet and upload your solutions as a single PDF.',
        dueDate: 'Dec 20, 2026',
        maxScore: 20,
      });
    }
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
    code: 'MTH-S3-01',
    term: 'Term One',
    status: 'Published',
    price: 180,
    enrolledStudents: 420,
    updatedAt: 'Today, 02:30 PM',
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
    code: 'PHY-S2-01',
    term: 'Term One',
    status: 'Published',
    price: 160,
    enrolledStudents: 310,
    updatedAt: 'Yesterday',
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
    code: 'ENG-S3-02',
    term: 'Term One',
    status: 'Published',
    price: 150,
    enrolledStudents: 540,
    updatedAt: '2 days ago',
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
    code: 'CHM-S1-01',
    term: 'Term One',
    status: 'Published',
    price: 140,
    enrolledStudents: 275,
    updatedAt: '3 days ago',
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
  {
    id: '5',
    image:
      'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85',
    title: 'Trigonometry & Analytic Geometry',
    instructor: 'Dr. Maya Hassan',
    year: '3rd Prep',
    description:
      'Master trigonometric ratios, coordinate midpoint, slope, and straight-line equations with past exam walkthroughs.',
    subject: 'Mathematics',
    code: 'MTH-P3-01',
    term: 'Term One',
    status: 'Published',
    price: 150,
    enrolledStudents: 260,
    updatedAt: 'Today, 11:15 AM',
    isPurchased: false,
    sections: buildSections('5', [
      'Basic trigonometric ratios',
      'Special angles (30°, 45°, 60°)',
      'Distance & midpoint formulas',
      'Slope & equation of a line',
    ]),
  },
  {
    id: '6',
    image:
      'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=85',
    title: 'Circle Geometry & Arcs Workshop',
    instructor: 'Dr. Maya Hassan',
    year: '3rd Prep',
    description:
      'Step-by-step preparation on chords, central and inscribed angles, and cyclic quadrilaterals.',
    subject: 'Mathematics',
    code: 'MTH-P3-02',
    term: 'Term Two',
    status: 'Draft',
    price: 140,
    enrolledStudents: 0,
    updatedAt: 'Draft · Edited yesterday',
    isPurchased: false,
    sections: buildSections('6', ['Circle definitions & chords', 'Central & inscribed angles']),
  },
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
  { id: 'courses', label: 'My Courses', icon: 'heroBookOpenMicro' },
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

export const MOCK_INSTRUCTOR_ASSESSMENTS: InstructorAssessment[] = [
  {
    id: 'assess-math-1',
    courseId: '1',
    courseTitle: 'Mathematics',
    title: 'Algebra & Functions Quiz',
    type: 'Quiz',
    dueDate: 'Dec 18, 2026',
    durationMinutes: 25,
    maxScore: 20,
    status: 'Published',
    questions: [
      {
        id: 'q-math-1',
        prompt: 'If f(x) = 2x² - 3x + 1, what is the value of f(2)?',
        points: 10,
        options: ['3', '5', '7', '9'],
        correctOptionIndex: 0,
      },
      {
        id: 'q-math-2',
        prompt: 'Which identity is equivalent to sin²(θ) + cos²(θ)?',
        points: 10,
        options: ['0', '1', 'tan(θ)', '2'],
        correctOptionIndex: 1,
      },
    ],
  },
  {
    id: 'assess-math-2',
    courseId: '1',
    courseTitle: 'Mathematics',
    title: 'Differentiation Problem Set',
    type: 'Assignment',
    dueDate: 'Dec 22, 2026',
    durationMinutes: 45,
    maxScore: 30,
    status: 'Published',
    questions: [
      {
        id: 'q-math-3',
        prompt: 'Find dy/dx for y = 4x³ - 5x + 7 and evaluate at x = 1.',
        points: 15,
        options: ['7', '12', '5', '9'],
        correctOptionIndex: 0,
      },
      {
        id: 'q-math-4',
        prompt: 'Determine the slope of the tangent line to y = x² at x = 3.',
        points: 15,
        options: ['3', '6', '9', '12'],
        correctOptionIndex: 1,
      },
    ],
  },
  {
    id: 'assess-phys-1',
    courseId: '2',
    courseTitle: 'Physics',
    title: 'Motion & Forces Midterm',
    type: 'Exam',
    dueDate: 'Dec 26, 2026',
    durationMinutes: 60,
    maxScore: 50,
    status: 'Draft',
    questions: [
      {
        id: 'q-phys-1',
        prompt: 'A 4 kg object accelerates at 3 m/s². What is the net force acting on it?',
        points: 25,
        options: ['7 N', '12 N', '1.33 N', '24 N'],
        correctOptionIndex: 1,
      },
      {
        id: 'q-phys-2',
        prompt: 'What is the SI unit of mechanical power?',
        points: 25,
        options: ['Joule', 'Newton', 'Watt', 'Pascal'],
        correctOptionIndex: 2,
      },
    ],
  },
  {
    id: 'assess-eng-1',
    courseId: '3',
    courseTitle: '(Online) English - Eazy Englizy',
    title: 'Reading & Grammar Checkpoint',
    type: 'Quiz',
    dueDate: 'Dec 15, 2026',
    durationMinutes: 20,
    maxScore: 20,
    status: 'Closed',
    questions: [
      {
        id: 'q-eng-1',
        prompt: 'Choose the sentence with the correct conditional structure.',
        points: 20,
        options: [
          'If she studies hard, she will pass the exam.',
          'If she will study hard, she passes the exam.',
          'If she studied hard, she will pass the exam.',
          'If she study hard, she would pass the exam.',
        ],
        correctOptionIndex: 0,
      },
    ],
  },
];

export const MOCK_STUDENT_SUBMISSIONS: StudentSubmission[] = [
  {
    id: 'sub-1',
    assessmentId: 'assess-math-1',
    courseId: '1',
    studentName: 'Youssef Tarek',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 12, 2026 · 10:15 AM',
    status: 'Pending',
    score: null,
    maxScore: 20,
    feedback: '',
    answerSummary: 'Answered 2/2 questions · Selected 3 and 1 with full algebraic steps.',
  },
  {
    id: 'sub-2',
    assessmentId: 'assess-math-2',
    courseId: '1',
    studentName: 'Nourhan Adel',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 12, 2026 · 09:40 AM',
    status: 'Pending',
    score: null,
    maxScore: 30,
    feedback: '',
    answerSummary: 'Answered 2/2 questions · Uploaded derivative steps for tangent slope.',
  },
  {
    id: 'sub-3',
    assessmentId: 'assess-math-1',
    courseId: '1',
    studentName: 'Mariam Sherif',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 11, 2026 · 04:20 PM',
    status: 'Graded',
    score: 18,
    maxScore: 20,
    feedback: 'Strong algebraic substitution. Double check sign simplification on step 2.',
    answerSummary: 'Answered 2/2 questions · Minor arithmetic slip on final expansion.',
  },
  {
    id: 'sub-4',
    assessmentId: 'assess-eng-1',
    courseId: '3',
    studentName: 'Ziad Hossam',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 10, 2026 · 07:05 PM',
    status: 'Pending',
    score: null,
    maxScore: 20,
    feedback: '',
    answerSummary: 'Answered 1/1 questions · Provided short justification for first conditional.',
  },
  {
    id: 'sub-5',
    assessmentId: 'assess-eng-1',
    courseId: '3',
    studentName: 'Salma Hesham',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 10, 2026 · 05:30 PM',
    status: 'Graded',
    score: 19,
    maxScore: 20,
    feedback: 'Excellent grammar accuracy and clear explanation.',
    answerSummary: 'Answered 1/1 questions · Correct conditional selection and reasoning.',
  },
];

export const MOCK_STUDENT_PROGRESS: StudentCourseProgress[] = [
  {
    id: 'prog-1',
    studentName: 'Mariam Sherif',
    studentYear: '3rd Secondary',
    courseId: '1',
    courseTitle: 'Mathematics',
    completedLessons: 20,
    totalLessons: 24,
    completionPercent: 83,
    averageScore: 91,
    timeSpentHours: 14.5,
    lastActive: '2 hours ago',
    engagement: 'High',
  },
  {
    id: 'prog-2',
    studentName: 'Youssef Tarek',
    studentYear: '3rd Secondary',
    courseId: '1',
    courseTitle: 'Mathematics',
    completedLessons: 15,
    totalLessons: 24,
    completionPercent: 63,
    averageScore: 84,
    timeSpentHours: 9.8,
    lastActive: 'Today, 10:15 AM',
    engagement: 'Moderate',
  },
  {
    id: 'prog-3',
    studentName: 'Nourhan Adel',
    studentYear: '3rd Secondary',
    courseId: '1',
    courseTitle: 'Mathematics',
    completedLessons: 6,
    totalLessons: 24,
    completionPercent: 25,
    averageScore: 54,
    timeSpentHours: 3.2,
    lastActive: '6 days ago',
    engagement: 'At Risk',
  },
  {
    id: 'prog-4',
    studentName: 'Omar Ehab',
    studentYear: '2nd Secondary',
    courseId: '2',
    courseTitle: 'Physics',
    completedLessons: 18,
    totalLessons: 24,
    completionPercent: 75,
    averageScore: 86,
    timeSpentHours: 11.4,
    lastActive: 'Yesterday',
    engagement: 'High',
  },
  {
    id: 'prog-5',
    studentName: 'Hana Mostafa',
    studentYear: '2nd Secondary',
    courseId: '2',
    courseTitle: 'Physics',
    completedLessons: 7,
    totalLessons: 24,
    completionPercent: 29,
    averageScore: 48,
    timeSpentHours: 2.6,
    lastActive: '9 days ago',
    engagement: 'At Risk',
  },
  {
    id: 'prog-6',
    studentName: 'Salma Hesham',
    studentYear: '3rd Secondary',
    courseId: '3',
    courseTitle: '(Online) English - Eazy Englizy',
    completedLessons: 22,
    totalLessons: 24,
    completionPercent: 92,
    averageScore: 95,
    timeSpentHours: 16.0,
    lastActive: '1 hour ago',
    engagement: 'High',
  },
  {
    id: 'prog-7',
    studentName: 'Ziad Hossam',
    studentYear: '3rd Secondary',
    courseId: '3',
    courseTitle: '(Online) English - Eazy Englizy',
    completedLessons: 13,
    totalLessons: 24,
    completionPercent: 54,
    averageScore: 74,
    timeSpentHours: 7.1,
    lastActive: '2 days ago',
    engagement: 'Moderate',
  },
];

export const DEMO_HOMEWORK_PDF_URL =
  'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

export const MOCK_HOMEWORK_SUBMISSIONS: HomeworkSubmission[] = [
  {
    id: 'hw-demo-1',
    lessonId: 'demo-homework-1',
    lessonTitle: 'Differentiation — problem set',
    lectureTitle: 'Differentiation',
    courseId: '1',
    courseTitle: 'Mathematics',
    studentName: 'Hana Mostafa',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 12, 2026 · 06:40 PM',
    fileName: 'hana-differentiation-homework.pdf',
    fileSize: '1.8 MB',
    fileUrl: DEMO_HOMEWORK_PDF_URL,
    maxScore: 20,
    status: 'Pending',
    score: null,
    feedback: '',
  },
  {
    id: 'hw-demo-2',
    lessonId: 'demo-homework-2',
    lessonTitle: 'Limits practice sheet',
    lectureTitle: 'Applications and problem solving',
    courseId: '1',
    courseTitle: 'Mathematics',
    studentName: 'Youssef Tarek',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 12, 2026 · 04:05 PM',
    fileName: 'youssef-limits-practice.pdf',
    fileSize: '940 KB',
    fileUrl: DEMO_HOMEWORK_PDF_URL,
    maxScore: 15,
    status: 'Pending',
    score: null,
    feedback: '',
  },
  {
    id: 'hw-demo-3',
    lessonId: 'demo-homework-3',
    lessonTitle: 'Trigonometric identities drill',
    lectureTitle: 'Trigonometric identities',
    courseId: '1',
    courseTitle: 'Mathematics',
    studentName: 'Mariam Sherif',
    studentYear: '3rd Secondary',
    submittedAt: 'Dec 11, 2026 · 08:20 PM',
    fileName: 'mariam-identities-drill.pdf',
    fileSize: '2.3 MB',
    fileUrl: DEMO_HOMEWORK_PDF_URL,
    maxScore: 20,
    status: 'Graded',
    score: 18,
    feedback: 'Clean working throughout. Show the double-angle substitution before simplifying.',
  },
];
