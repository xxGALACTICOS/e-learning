export interface LessonItem {
  id: string;
  type: 'video' | 'quiz';
  title: string;
  duration: number;
  videoId?: string;
  completed?: boolean;
}
