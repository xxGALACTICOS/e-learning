import { ApiLessonDetail, ApiSection } from './api/course-api.models';

export interface CurriculumSection {
  id: string;
  name: string;
  position: number;
  lessons: ApiLessonDetail[];
}

/** Course -> section -> lesson. Preserves backend section and lesson ordering. */
export function toCurriculum(
  lessons: ApiLessonDetail[],
  apiSections?: ApiSection[],
): CurriculumSection[] {
  const sortedLessons = [...lessons].sort((a, b) => a.position - b.position);
  const sections = new Map<string, CurriculumSection>();

  if (apiSections?.length) {
    for (const section of [...apiSections].sort((a, b) => a.position - b.position)) {
      sections.set(section.id, {
        id: section.id,
        name: section.name?.trim() || 'عام',
        position: section.position,
        lessons: [],
      });
    }
  }

  for (const lesson of sortedLessons) {
    const id = lesson.sectionId;
    const name = lesson.sectionName?.trim() || 'عام';
    const existing = sections.get(id);
    if (existing) {
      existing.lessons.push(lesson);
    } else {
      sections.set(id, {
        id,
        name,
        position: sections.size + 1,
        lessons: [lesson],
      });
    }
  }

  return [...sections.values()];
}

export function formatSize(bytes: number | null | undefined): string {
  if (!bytes) return '';
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} ك.ب`
    : `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}
