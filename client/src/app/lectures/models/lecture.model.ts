import { LessonItem } from '../../lessons/models/lesson.model';

export interface LectureSection {
  id: string;
  title: string;
}

export interface Lecture {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  duration: string;
  price: number | null;
  sections?: LectureSection[];
  items: LessonItem[];
}
