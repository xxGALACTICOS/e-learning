import { Lecture } from '../../lectures/models/lecture.model';
import { LessonItem } from '../../lessons/models/lesson.model';
import { Section } from '../models/course-section.model';
import { Course } from '../models/course.model';

export interface StudentSection {
  id: string;
  title: string;
  items: LessonItem[];
}

export interface LocatedLesson {
  section: Section;
  lecture: Lecture;
  lesson: LessonItem;
}

/** Published lessons of a section, flattened across the internal lecture grouping. */
export function sectionLessons(section: Section): LessonItem[] {
  return section.lectures
    .flatMap((lecture) => lecture.items)
    .filter((item) => item.status !== 'Draft');
}

/** Published lessons of a course, in section order. */
export function courseLessons(course: Course): LessonItem[] {
  return course.sections.flatMap(sectionLessons);
}

/** Section → lessons shape rendered on the student side. */
export function studentSections(course: Course): StudentSection[] {
  return course.sections.map((section) => ({
    id: section.id,
    title: section.title,
    items: sectionLessons(section),
  }));
}

/** Finds a published lesson anywhere in the course, together with its section. */
export function findCourseLesson(
  course: Course | undefined,
  lessonId: string | null | undefined,
): LocatedLesson | undefined {
  if (!course || !lessonId) return undefined;

  for (const section of course.sections) {
    for (const lecture of section.lectures) {
      const lesson = lecture.items.find(
        (item) => item.id === lessonId && item.status !== 'Draft',
      );
      if (lesson) return { section, lecture, lesson };
    }
  }

  return undefined;
}
