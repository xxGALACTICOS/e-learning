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

export interface ApiQuizEditQuestion {
  question: string;
  choices: string[];
  correctAnswer: string;
  imageObjectKey?: string | null;
}

export interface ApiQuizMaterialResponse {
  id: string;
  lessonId: string;
  courseId: string;
  name: string;
  questions: ApiQuizEditQuestion[];
}

export interface ApiUpdateQuizPayload {
  name?: string;
  description?: string;
  sectionName?: string;
  position?: number;
  published?: boolean;
  questions?: ApiQuizEditQuestion[];
}

export interface ApiHomeworkSubmission {
  id: string;
  lessonId: string;
  lessonTitle: string;
  lectureTitle: string;
  courseId: string;
  courseTitle: string;
  studentId: number | null;
  studentName: string;
  studentYear: string;
  content: string | null;
  fileUrl: string | null;
  objectKey: string | null;
  fileName: string | null;
  fileSize: string | null;
  contentType: string | null;
  status: 'Pending' | 'Graded';
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  submittedAt: string | null;
  gradedAt: string | null;
}

export interface ApiHomeworkUploadIntentPayload {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface ApiSubmitHomeworkPayload {
  content?: string;
  fileUrl?: string;
  objectKey?: string;
  fileName?: string;
  fileSize?: number;
  contentType?: string;
  maxScore?: number;
}

export interface ApiGradeHomeworkPayload {
  score: number;
  feedback?: string;
}

export interface ApiPublicCourse {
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
  instructorUsername?: string | null;
  lessonCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiPublicCourseDetail {
  course: ApiPublicCourse;
  lessons: ApiLesson[];
}

export interface ApiPublicInstructor {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  name: string | null;
  image: string | null;
  bio: string | null;
  subject?: ApiSubject | null;
  specialization: string | null;
  status: string;
  courseCount: number;
}

export interface ApiPublicInstructorDetail {
  instructor: ApiPublicInstructor;
  courses: ApiPublicCourse[];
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


export interface ApiInstructorProgressRow {
  id: number;
  studentId: number;
  studentName: string;
  studentYear: ApiGrade;
  courseId: string;
  courseTitle: string;
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  averageScore: number;
  engagement: 'High' | 'Moderate' | 'At Risk';
}
