export type ProfileTab = 'progress' | 'homeworks' | 'grades' | 'personal';
export type CourseStatus = 'Not started' | 'In progress' | 'Completed';

export interface ProfileTabItem {
  id: ProfileTab;
  label: string;
  icon: string;
}

export interface ProfileField {
  label: string;
  value: string;
}

export interface CourseProgress {
  courseId: string;
  title: string;
  image: string;
  completedLessons: number;
  totalLessons: number;
  percent: number;
  completedQuizzes: number;
  averageGrade: number | null;
  homeworkSubmittedCount: number;
  homeworkGradedCount: number;
  homeworkPendingCount: number;
  status: CourseStatus;
}

export interface GradeRow {
  id: string;
  courseId: string;
  course: string;
  lessonId: string;
  assessment: string;
  score: number;
  max: number;
  percent: number;
  date: string;
}

export interface StudentHomeworkRow {
  id: string;
  courseId: string;
  courseName: string;
  sectionName: string | null;
  lessonId: string;
  lessonName: string;
  fileName: string;
  sizeLabel: string;
  downloadUrl: string;
  status: 'SUBMITTED' | 'GRADED';
  score: number | null;
  maxScore: number;
  percent: number | null;
  feedback: string;
  submittedDate: string;
  gradedDate: string;
}

export interface StudentAnalyticsSummary {
  totalCompletedLessons: number;
  totalLessons: number;
  completedCourses: number;
  totalQuizzesTaken: number;
  averageQuizPercent: number | null;
  totalHomeworksSubmitted: number;
  gradedHomeworks: number;
  pendingHomeworks: number;
  averageHomeworkPercent: number | null;
  strongestCourse: CourseProgress | null;
  focusNextCourse: CourseProgress | null;
}
