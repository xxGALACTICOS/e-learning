import { Section } from './course-section.model';

export type CourseStatus = 'Published' | 'Draft' | 'Archived';

export interface Course {
  id: string;
  image: string;
  title: string;
  instructor: string;
  year: string;
  description: string;
  subject: string;
  code?: string;
  term?: string;
  status?: CourseStatus;
  price?: number;
  enrolledStudents?: number;
  updatedAt?: string;
  isPurchased?: boolean;
  /** Backend grade enum + origin flag for API-backed courses. */
  grade?: string;
  source?: 'api' | 'local';
  lessonCount?: number;
  sections: Section[];
}
