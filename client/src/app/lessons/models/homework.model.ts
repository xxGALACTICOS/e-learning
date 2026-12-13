export type HomeworkStatus = 'Pending' | 'Graded';

export interface HomeworkSubmission {
  id: string;
  lessonId: string;
  lessonTitle: string;
  lectureTitle: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  studentYear: string;
  submittedAt: string;
  fileName: string;
  fileSize: string;
  fileUrl: string;
  maxScore: number;
  status: HomeworkStatus;
  score: number | null;
  feedback: string;
}

export type HomeworkUploadInput = Omit<
  HomeworkSubmission,
  'id' | 'submittedAt' | 'status' | 'score' | 'feedback'
>;
