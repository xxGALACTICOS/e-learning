import { Course } from '../../courses/models/course.model';

export type ProfileTab = 'progress' | 'courses' | 'grades' | 'personal';
export type CourseStatus = 'Completed' | 'In progress';

export interface ProfileTabItem {
  id: ProfileTab;
  label: string;
  icon: string;
}

export interface ProfileField {
  label: string;
  value: string;
}

export interface CourseProgress {
  course: Course;
  completedLessons: number;
  totalLessons: number;
  percent: number;
  grade: number;
  status: CourseStatus;
}

export interface GradeRow {
  id: string;
  course: string;
  assessment: string;
  score: number;
  max: number;
  percent: number;
  date: string;
}
