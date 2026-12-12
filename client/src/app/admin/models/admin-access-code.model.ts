export interface AdminAccessCode {
  id: number;
  code: string;
  courseId: string;
  batchId: string;
  usedLectureId: string | null;
  usedBy: number | null;
  createdAt: string;
  usedAt: string | null;
}


