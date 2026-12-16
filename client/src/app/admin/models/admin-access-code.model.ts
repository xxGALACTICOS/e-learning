export interface AdminAccessCode {
  id: number;
  code: string;
  courseId: string;
  batchId: string;
  usedLectureId?: string | null;
  usedBy: string | number | null;
  createdAt: string;
  usedAt: string | null;
  used?: boolean;
}
