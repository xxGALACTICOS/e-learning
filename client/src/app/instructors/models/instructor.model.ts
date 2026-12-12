export const INSTRUCTOR_SUBJECTS = [
  'math',
  'science',
  'english',
  'arabic',
  'history',
] as const;

export type InstructorSubject = (typeof INSTRUCTOR_SUBJECTS)[number];
