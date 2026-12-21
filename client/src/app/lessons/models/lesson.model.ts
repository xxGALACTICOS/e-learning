import type { Quiz } from '../../quiz/models/quiz.model';

export type LessonContentType = 'video' | 'pdf' | 'article' | 'quiz' | 'homework';

export type LessonEditorType = 'video' | 'article' | 'quiz' | 'homework';

export type ContentPublishStatus = 'Published' | 'Draft';

export interface LessonItem {
  id: string;
  type: LessonContentType;
  title: string;
  duration: number;
  videoId?: string;
  videoUrl?: string;
  fileUrl?: string;
  description?: string;
  fileName?: string;
  fileSize?: string;
  contentType?: string;
  materialUrl?: string;
  articleContent?: string;
  sectionId?: string;
  instructions?: string;
  dueDate?: string;
  maxScore?: number;
  questionCount?: number;
  passScore?: number;
  status?: ContentPublishStatus;
  quiz?: Quiz;
  completed?: boolean;
}
