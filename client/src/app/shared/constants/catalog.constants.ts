import { InstructorDetailGroup } from '../../instructors/models/instructor.model';
import { StudioGrade } from '../../instructor-portal/models/instructor-portal.model';
import { ProfileTabItem } from '../../profile/models/profile.model';

export interface HomeStat {
  value: number;
  label: string;
}

export const ACADEMIC_YEARS: string[] = [
  '1st Prep',
  '2nd Prep',
  '3rd Prep',
  '1st Secondary',
  '2nd Secondary',
  '3rd Secondary',
];

export const COURSE_TERMS: string[] = ['Term One', 'Term Two', 'Final Revision'];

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

export const HOME_STATS: HomeStat[] = [
  { value: 25000, label: 'Enrolled Students' },
  { value: 1200, label: 'Expert Instructors' },
  { value: 350, label: 'Live Classrooms' },
];

export const PROFILE_TABS: ProfileTabItem[] = [
  { id: 'progress', label: 'Progress', icon: 'heroChartBarMicro' },
  { id: 'courses', label: 'My Courses', icon: 'heroBookOpenMicro' },
  { id: 'grades', label: 'Gradings', icon: 'heroAcademicCapMicro' },
  { id: 'personal', label: 'Personal Information', icon: 'heroUserMicro' },
];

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
      'Thanaweya Amma flagship tracks, intensive exam camps, and full assessment banks.',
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
