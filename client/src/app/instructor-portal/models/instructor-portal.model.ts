export type InstructorTab = 'overview' | 'courses' | 'assessments' | 'progress' | 'settings';

// Kept for the legacy studio topbar component while its routes are consolidated.
export type InstructorSection = 'studio' | 'assessments' | 'progress';

export interface InstructorTabItem {
  id: InstructorTab;
  label: string;
  icon: string;
}

export interface StudioGrade {
  id: string;
  code: string;
  label: string;
  stage: 'Preparatory' | 'Secondary';
  description: string;
  icon: string;
  featuredBadge?: string;
  accentColor: 'blue' | 'indigo' | 'emerald' | 'amber';
}

export type AssessmentType = 'Quiz' | 'Assignment' | 'Exam';
export type AssessmentStatus = 'Draft' | 'Published' | 'Closed';

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  points: number;
  options: string[];
  correctOptionIndex: number;
}

export interface InstructorAssessment {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  type: AssessmentType;
  dueDate: string;
  durationMinutes: number;
  maxScore: number;
  status: AssessmentStatus;
  questions: AssessmentQuestion[];
  /** Homework lessons are graded from uploaded PDFs instead of quiz questions. */
  source?: 'manual' | 'homework';
}

export type SubmissionStatus = 'Pending' | 'Graded';

export interface StudentSubmission {
  id: string;
  assessmentId: string;
  courseId: string;
  studentName: string;
  studentYear: string;
  submittedAt: string;
  status: SubmissionStatus;
  score: number | null;
  maxScore: number;
  feedback: string;
  answerSummary: string;
  lessonTitle?: string;
  lectureTitle?: string;
  courseTitle?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
}

export type EngagementLevel = 'High' | 'Moderate' | 'At Risk';

export interface StudentCourseProgress {
  id: string;
  studentName: string;
  studentYear: string;
  courseId: string;
  courseTitle: string;
  completedLessons: number;
  totalLessons: number;
  completionPercent: number;
  averageScore: number;
  timeSpentHours: number;
  lastActive: string;
  engagement: EngagementLevel;
  instructorNote?: string;
}
