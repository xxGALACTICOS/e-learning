export const INSTRUCTOR_SUBJECTS = [
  'math',
  'science',
  'english',
  'arabic',
  'history',
] as const;

export type InstructorSubject = (typeof INSTRUCTOR_SUBJECTS)[number];

export interface InstructorDetailGroup {
  title: string;
  badges: string[];
}

export interface InstructorProfileView {
  id?: number;
  username: string;
  name: string;
  image: string;
  bio: string;
  specialization?: string;
  subject: InstructorSubject;
}

/** Static UI option catalogue for instructor profile teaching tags. */
export const TEACHING_DETAIL_OPTIONS: readonly InstructorDetailGroup[] = [
  {
    title: 'Academic Systems',
    badges: ['Egyptian Baccalaureate', 'IGCSE', 'American Diploma'],
  },
  {
    title: 'Teaching Languages',
    badges: ['Arabic', 'English', 'French'],
  },
  {
    title: 'Academic Years',
    badges: [
      '1st Prep',
      '2nd Prep',
      '3rd Prep',
      '1st Secondary',
      '2nd Secondary',
      '3rd Secondary',
    ],
  },
];

export function toInstructorSubject(value: string | null | undefined): InstructorSubject {
  const normalized = (value ?? '').toLowerCase();
  if (normalized.includes('arabic')) return 'arabic';
  if (normalized.includes('english')) return 'english';
  if (normalized.includes('science') || normalized.includes('physics') || normalized.includes('chem') || normalized.includes('bio')) {
    return 'science';
  }
  if (normalized.includes('social') || normalized.includes('history') || normalized.includes('geo')) {
    return 'history';
  }
  return 'math';
}
