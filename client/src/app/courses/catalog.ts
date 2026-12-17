import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiCourse, ApiGrade, ApiLessonType } from './api/course-api.models';
import { CourseApiService } from './api/course-api.service';

export interface GradeInfo {
  id: ApiGrade;
  number: number;
  stage: 'Primary' | 'Preparatory' | 'Secondary';
  label: string;
  gradient: string;
}

const STAGE_GRADIENTS: Record<GradeInfo['stage'], string> = {
  Primary: 'from-[#f59e0b] to-[#ea580c]',
  Preparatory: 'from-[#0d9488] to-[#0e7490]',
  Secondary: 'from-[#4378ea] to-[#4338ca]',
};

function grade(id: ApiGrade, number: number, stage: GradeInfo['stage'], label: string): GradeInfo {
  return { id, number, stage, label, gradient: STAGE_GRADIENTS[stage] };
}

/** School order, youngest first. */
export const GRADES: GradeInfo[] = [
  grade('PRIMARY_3', 3, 'Primary', '3rd Primary'),
  grade('PRIMARY_4', 4, 'Primary', '4th Primary'),
  grade('PRIMARY_5', 5, 'Primary', '5th Primary'),
  grade('PRIMARY_6', 6, 'Primary', '6th Primary'),
  grade('PREP_1', 1, 'Preparatory', '1st Prep'),
  grade('PREP_2', 2, 'Preparatory', '2nd Prep'),
  grade('PREP_3', 3, 'Preparatory', '3rd Prep'),
  grade('SEC_1', 1, 'Secondary', '1st Secondary'),
  grade('SEC_2', 2, 'Secondary', '2nd Secondary'),
  grade('SEC_3', 3, 'Secondary', '3rd Secondary'),
];

export function findGrade(id: string | null | undefined): GradeInfo | undefined {
  return GRADES.find((entry) => entry.id === id);
}

export const MATERIAL_LABELS: Record<ApiLessonType, string> = {
  TUTORIAL: 'Video',
  ATTACHMENT: 'Document',
  QUIZ: 'Quiz',
  HOMEWORK: 'Homework',
};

/** The catalogue is paged (100 max), so walk every page before grouping by grade. */
export function listAllPublicCourses(api: CourseApiService): Observable<ApiCourse[]> {
  return api.listPublicCourses({ page: 0, size: 100 }).pipe(
    switchMap((first) => {
      const rest = Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) =>
        api.listPublicCourses({ page: i + 1, size: 100 }),
      );
      return rest.length
        ? forkJoin(rest).pipe(map((pages) => [first, ...pages].flatMap((page) => page.content)))
        : of(first.content);
    }),
  );
}
