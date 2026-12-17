export type ApiGrade =
  | 'PRIMARY_3' | 'PRIMARY_4' | 'PRIMARY_5' | 'PRIMARY_6'
  | 'PREP_1' | 'PREP_2' | 'PREP_3'
  | 'SEC_1' | 'SEC_2' | 'SEC_3';

export type ApiLessonType = 'TUTORIAL' | 'ATTACHMENT' | 'QUIZ' | 'HOMEWORK';

export type ApiCourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ApiCourse {
  id: string;
  name: string;
  description: string;
  grade: ApiGrade;
  price: number;
  coverImage: string | null;
  subject?: string | null;
  status?: ApiCourseStatus;
  teacherId?: number | null;
  teacherName?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ApiLesson {
  id: string;
  name: string;
  description: string;
  type: ApiLessonType;
  sectionId: string;
  sectionName: string;
  position: number;
  materialId: string | null;
  courseId: string;
}

export interface ApiLessonDetail extends ApiLesson {
  objectKey: string | null;
  url: string | null;
  contentType: string | null;
  sizeBytes: number | null;
}

export interface ApiSection {
  id: string;
  courseId: string;
  name: string;
  position: number;
}

export interface ApiCourseWithLessons extends ApiCourse {
  sections: ApiSection[];
  lessons: ApiLessonDetail[];
}

export interface CreateApiSection { name: string; position: number; }
export interface UpdateApiSection { name?: string; position?: number; }

export interface CreateApiCourse {
  name: string;
  description: string;
  grade: ApiGrade;
  price: number;
  coverImage?: string | null;
  subject?: string | null;
  teacherId?: number | null;
}

export interface UpdateApiCourse {
  name?: string;
  description?: string;
  grade?: ApiGrade;
  price?: number;
  coverImage?: string | null;
  subject?: string | null;
  teacherId?: number | null;
  status?: ApiCourseStatus;
}

export interface CreateApiLesson {
  name: string;
  description: string;
  type: ApiLessonType;
  sectionId: string;
  position: number;
  objectKey?: string;
  sizeBytes?: number;
  contentType?: string;
  youtubeUrl?: string;
  materialId?: string;
}

export interface UpdateApiLesson {
  name?: string;
  description?: string;
  sectionId?: string;
  position?: number;
}

export interface ApiMaterial {
  fileName: string | null;
  id: string;
  objectKey: string | null;
  type: ApiLessonType;
  lessonId: string;
  courseId: string;
}

export interface ApiWatchResponse {
  lessonId: string;
  materialId: string;
  objectKey: string | null;
  url: string;
  contentType: string | null;
  sizeBytes: number | null;
  expiresInSeconds: number;
}

export interface CreateApiUpload {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  courseId: string;
  type: ApiLessonType;
  lessonName: string;
  lessonDescription: string;
  sectionId: string;
  position: number;
  lessonId?: string;
}

export interface ApiUploadIntent {
  uploadId: string;
  presignedUrl: string;
  objectKey: string;
  method: 'PUT' | string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
  replayed: boolean;
}

export interface CreateApiQuiz {
  name: string;
  description: string;
  sectionId: string;
  position: number;
  questions: {
    question: string;
    choices: string[];
    correctAnswer: string;
    imageObjectKey?: string;
  }[];
}

export interface UpdateApiQuiz {
  questions: { question: string; choices: string[]; correctAnswer: string; imageObjectKey?: string }[];
}

export interface ApiQuizCreated {
  id: string;
  lessonId: string;
  courseId: string;
  name: string;
  questions: ApiQuizPreviewQuestion[];
}

export interface ApiQuizPreviewQuestion {
  question: string;
  choices: string[];
  correctAnswer: string;
  imageObjectKey?: string | null;
}

export interface ApiQuizPreview {
  id: string;
  lessonId: string;
  courseId: string;
  name: string;
  questions: ApiQuizPreviewQuestion[];
}
