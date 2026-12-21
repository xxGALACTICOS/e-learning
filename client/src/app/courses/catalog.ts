import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiCourse, ApiGrade, ApiLessonType } from './api/course-api.models';
import { CourseApiService } from './api/course-api.service';

export interface GradeInfo {
  id: ApiGrade;
  number: number;
  stage: 'الابتدائية' | 'الإعدادية' | 'الثانوية';
  label: string;
  gradient: string;
}

const STAGE_GRADIENTS: Record<GradeInfo['stage'], string> = {
  الابتدائية: 'from-[#f59e0b] to-[#ea580c]',
  الإعدادية: 'from-[#0d9488] to-[#0e7490]',
  الثانوية: 'from-[#4378ea] to-[#4338ca]',
};

function grade(id: ApiGrade, number: number, stage: GradeInfo['stage'], label: string): GradeInfo {
  return { id, number, stage, label, gradient: STAGE_GRADIENTS[stage] };
}

/** School order, youngest first. */
export const GRADES: GradeInfo[] = [
  grade('PRIMARY_3', 3, 'الابتدائية', 'الثالث الابتدائي'),
  grade('PRIMARY_4', 4, 'الابتدائية', 'الرابع الابتدائي'),
  grade('PRIMARY_5', 5, 'الابتدائية', 'الخامس الابتدائي'),
  grade('PRIMARY_6', 6, 'الابتدائية', 'السادس الابتدائي'),
  grade('PREP_1', 1, 'الإعدادية', 'الأول الإعدادي'),
  grade('PREP_2', 2, 'الإعدادية', 'الثاني الإعدادي'),
  grade('PREP_3', 3, 'الإعدادية', 'الثالث الإعدادي'),
  grade('SEC_1', 1, 'الثانوية', 'الأول الثانوي'),
  grade('SEC_2', 2, 'الثانوية', 'الثاني الثانوي'),
  grade('SEC_3', 3, 'الثانوية', 'الثالث الثانوي'),
];

export function findGrade(id: string | null | undefined): GradeInfo | undefined {
  return GRADES.find((entry) => entry.id === id);
}

export const MATERIAL_LABELS: Record<ApiLessonType, string> = {
  TUTORIAL: 'فيديو',
  ATTACHMENT: 'ملف مرفق',
  QUIZ: 'اختبار',
  HOMEWORK: 'واجب',
};

/** The catalogue is paged (100 max), so walk every page before grouping or filtering. */
export function listAllPublicCourses(api: CourseApiService, grade?: string): Observable<ApiCourse[]> {
  return api.listPublicCourses({ grade, page: 0, size: 100 }).pipe(
    switchMap((first) => {
      const rest = Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) =>
        api.listPublicCourses({ grade, page: i + 1, size: 100 }),
      );
      return rest.length
        ? forkJoin(rest).pipe(map((pages) => [first, ...pages].flatMap((page) => page.content)))
        : of(first.content);
    }),
  );
}
