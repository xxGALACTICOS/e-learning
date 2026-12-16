import { ApiGrade } from '../../courses/models/course-api.model';

export interface ApiStudentProfile {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: ApiGrade;
}

export interface ApiStudentDashboardCourse {
  courseId: string;
  courseName: string;
  coverImage: string | null;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  completedQuizzes: number;
  averageGrade: number | null;
}

export interface ApiStudentDashboard {
  enrolledCourses: number;
  overallProgress: number;
  completedQuizzes: number;
  courses: ApiStudentDashboardCourse[];
}

export interface ApiEnrollment {
  id: number;
  courseId: string;
  courseName: string;
  coverImage: string | null;
  grade: ApiGrade;
  enrolledAt: string;
}

export interface ApiCourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  percentage: number;
  completedLessonIds: string[];
}
