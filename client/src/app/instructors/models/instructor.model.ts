export const INSTRUCTOR_SUBJECTS = [
  'math',
  'science',
  'english',
  'arabic',
  'history',
] as const;

export type InstructorSubject = (typeof INSTRUCTOR_SUBJECTS)[number];
export type InstructorTab = 'overview' | 'courses' | 'assessments' | 'progress' | 'settings';

// Kept for the legacy studio topbar component while its routes are consolidated.
export type InstructorSection = 'studio' | 'assessments' | 'progress';

export interface InstructorTabItem {
  id: InstructorTab;
  label: string;
  icon: string;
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

/** Neutral starting shape used while profile data loads from the server. */
export const EMPTY_INSTRUCTOR: Instructor = {
  username: '',
  name: '',
  image: '',
  bio: '',
  subject: 'math',
};
