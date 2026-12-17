import { ApiLessonDetail } from './api/course-api.models';

export interface CurriculumSection {
  name: string;
  lessons: ApiLessonDetail[];
}

/** Course -> section -> lesson. Each lesson carries one material. */
export function toCurriculum(lessons: ApiLessonDetail[]): CurriculumSection[] {
  const sections = new Map<string, { name: string; lessons: ApiLessonDetail[] }>();
  for (const lesson of [...lessons].sort((a, b) => a.position - b.position)) {
    const id = lesson.sectionId;
    const name = lesson.sectionName?.trim() || 'General';
    const section = sections.get(id) ?? { name, lessons: [] };
    section.lessons.push(lesson);
    sections.set(id, section);
  }
  return [...sections.values()];
}

export function formatSize(bytes: number | null | undefined): string {
  if (!bytes) return '';
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
