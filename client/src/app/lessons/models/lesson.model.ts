export type LessonContentType = 'video' | 'pdf' | 'article' | 'quiz';

export type ContentPublishStatus = 'Published' | 'Draft';

export interface LessonItem {
  id: string;
  type: LessonContentType;
  title: string;
  duration: number;
  videoId?: string;
  fileUrl?: string;
  description?: string;
  fileName?: string;
  fileSize?: string;
  articleContent?: string;
  questionCount?: number;
  passScore?: number;
  status?: ContentPublishStatus;
  completed?: boolean;
}
