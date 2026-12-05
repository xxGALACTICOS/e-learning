export interface LessonItem {
  type: 'video' | 'quiz';
  title: string;
  completed?: boolean;
}

export interface Lecture {
  id: string;
  title: string;
  duration: string;
  price: number | null;
  items: LessonItem[];
}
