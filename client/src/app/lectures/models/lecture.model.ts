import { LessonItem } from '../../lessons/models/lesson.model';

export interface Lecture {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  duration: string;
  price: number | null;
  items: LessonItem[];
}
