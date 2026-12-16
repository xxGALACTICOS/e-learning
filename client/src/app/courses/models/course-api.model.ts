export type ApiGrade =
  | 'PREP_1'
  | 'PREP_2'
  | 'PREP_3'
  | 'SEC_1'
  | 'SEC_2'
  | 'SEC_3';

export type ApiSubject =
  | 'MATHEMATICS'
  | 'ARABIC'
  | 'ENGLISH'
  | 'SCIENCE'
  | 'SOCIAL_STUDIES';

export type ApiCourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type ApiLessonType = 'TUTORIAL' | 'ATTACHMENT' | 'QUIZ' | 'HOMEWORK';

export interface ApiPage<T> {
  content: T[];
  totalElements?: number;
  totalPages?: number;
  number?: number;
  size?: number;
}

export interface ApiCourse {
  id: string;
  name: string;
  description: string;
  grade: ApiGrade;
  price: number;
  coverImage: string | null;
  subject?: ApiSubject | null;
  status?: ApiCourseStatus;
  code?: string | null;
  teacherId?: number | null;
  instructorName?: string | null;
  lessonCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiLesson {
  id: string;
  name: string;
  description: string;
  type: ApiLessonType;
  sectionName: string;
  position: number;
  materialId: string | null;
  courseId: string;
  externalUrl?: string | null;
  content?: string | null;
  published?: boolean;
  objectKey?: string | null;
  url?: string | null;
  contentType?: string | null;
  sizeBytes?: number | null;
}

export interface ApiCourseWithLessons {
  id: string;
  name: string;
  description: string;
  grade: ApiGrade;
  price: number;
  coverImage: string | null;
  lessons?: ApiLesson[];
  subject?: ApiSubject | null;
  status?: ApiCourseStatus;
  code?: string | null;
  teacherId?: number | null;
  instructorName?: string | null;
  lessonCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiMaterial {
  fileName: string;
  id: string;
  objectKey: string;
  type: ApiLessonType;
  lessonId: string;
  courseId: string;
}

export interface ApiCreateCoursePayload {
  name: string;
  description: string;
  grade: ApiGrade;
  price: number;
  coverImage?: string | null;
  subject?: ApiSubject | null;
  status?: ApiCourseStatus;
  code?: string | null;
}

export type ApiUpdateCoursePayload = Partial<ApiCreateCoursePayload>;

export interface ApiCreateLessonLinkPayload {
  name: string;
  description: string;
  type: Exclude<ApiLessonType, 'QUIZ'>;
  sectionName: string;
  position: number;
  externalUrl?: string;
  content?: string;
  published?: boolean;
  youtubeUrl?: string;
  materialId?: string;
  objectKey?: string;
  sizeBytes?: number;
  contentType?: string;
}

export interface ApiCreateLessonPayload {
  name: string;
  description: string;
  type: Exclude<ApiLessonType, 'QUIZ'>;
  sectionName: string;
  position: number;
  objectKey?: string;
  sizeBytes?: number;
  contentType?: string;
  youtubeUrl?: string;
  materialId?: string;
  /** Not part of the backend DTO yet; tolerated/ignored by the server. */
  content?: string;
  externalUrl?: string;
  published?: boolean;
}

export interface ApiUpdateLessonPayload {
  name?: string;
  description?: string;
  sectionName?: string;
  position?: number;
  externalUrl?: string;
  content?: string;
  published?: boolean;
}

export interface ApiUploadIntentPayload {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  courseId: string;
  type: Exclude<ApiLessonType, 'QUIZ'>;
  lessonName: string;
  lessonDescription: string;
  sectionName: string;
  position: number;
}

export interface ApiUploadResponse {
  presignedUrl: string;
  objectKey: string;
  method: string;
  expiresInSeconds: number;
  requiredHeaders: Record<string, string>;
  replayed: boolean;
}

export interface ApiWebhookResponse {
  received: boolean;
  eventId: string;
  duplicate: boolean;
  status: string;
  lessonId: string | null;
  materialId: string | null;
}

export interface ApiCreateQuizPayload {
  name: string;
  description: string;
  sectionName: string;
  position: number;
  questions: {
    question: string;
    choices: string[];
    correctAnswer: string;
  }[];
}

export interface ApiQuizMaterialResponse {
  id: string;
  lessonId: string;
  courseId: string;
  name: string;
  questions: unknown[];
}

export interface ApiLessonWatchResponse {
  lessonId: string;
  materialId: string | null;
  objectKey: string | null;
  url: string;
  contentType: string | null;
  sizeBytes: number | null;
  expiresInSeconds: number;
}

export interface ApiQuizQuestion {
  question: string;
  choices: string[];
  imageUrl?: string | null;
}

export interface ApiQuizResponse {
  lessonId: string;
  questions: ApiQuizQuestion[];
}

export interface ApiQuizResult {
  id: number;
  lessonId: string;
  score: number;
  totalQuestions: number;
  submittedAt: string;
}

export interface ApiGradeOption {
  code: ApiGrade;
  displayName: string;
}
