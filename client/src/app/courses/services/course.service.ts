import { computed, Injectable, signal } from '@angular/core';
import { Course, CourseStatus } from '../models/course.model';
import { Section } from '../models/course-section.model';
import { Lecture } from '../../lectures/models/lecture.model';
import {
  ContentPublishStatus,
  LessonContentType,
  LessonItem,
} from '../../lessons/models/lesson.model';
import { MOCK_COURSES } from '../../data/mock-data';

export interface CreateCourseInput {
  title: string;
  subject: string;
  year: string;
  instructor: string;
  description: string;
  image: string;
  code?: string;
  term?: string;
  status?: CourseStatus;
  price?: number;
}

export interface CreateLectureInput {
  title: string;
  description: string;
  price: number | null;
}

export interface CreateLessonItemInput {
  type: LessonContentType;
  title: string;
  duration: number;
  videoId?: string;
  fileUrl?: string;
  description?: string;
  fileName?: string;
  fileSize?: string;
  articleContent?: string;
  questionCount?: number;
  passScore?: number;
  status?: ContentPublishStatus;
}

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly coursesState = signal<Course[]>(structuredClone(MOCK_COURSES));

  readonly courses = this.coursesState.asReadonly();
  readonly publishedCourses = computed(() =>
    this.coursesState().filter((course) => (course.status ?? 'Published') === 'Published'),
  );

  getCourses(): Course[] {
    return this.coursesState();
  }

  getCourseById(id: string): Course | undefined {
    return this.coursesState().find((course) => course.id === id);
  }

  createCourse(input: CreateCourseInput): Course {
    const id = `course-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const codePrefix = input.subject.trim().slice(0, 3).toUpperCase() || 'CRS';
    const course: Course = {
      id,
      title: input.title.trim(),
      subject: input.subject.trim(),
      year: input.year,
      instructor: input.instructor.trim(),
      description: input.description.trim(),
      image: input.image.trim(),
      code: input.code?.trim() || `${codePrefix}-${Math.floor(100 + Math.random() * 900)}`,
      term: input.term?.trim() || 'Term One',
      status: input.status ?? 'Published',
      price: input.price ?? 150,
      enrolledStudents: 0,
      updatedAt: 'Just now',
      isPurchased: false,
      sections: [
        {
          id: `${id}-term-1`,
          title: input.term?.trim() || 'Term One',
          lectures: [],
        },
      ],
    };

    this.coursesState.update((list) => [course, ...list]);
    return course;
  }

  updateCourse(courseId: string, patch: Partial<CreateCourseInput>): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              ...patch,
              title: patch.title !== undefined ? patch.title.trim() : course.title,
              subject: patch.subject !== undefined ? patch.subject.trim() : course.subject,
              instructor:
                patch.instructor !== undefined ? patch.instructor.trim() : course.instructor,
              description:
                patch.description !== undefined ? patch.description.trim() : course.description,
              image: patch.image !== undefined ? patch.image.trim() : course.image,
              code: patch.code !== undefined ? patch.code.trim() : course.code,
              term: patch.term !== undefined ? patch.term.trim() : course.term,
              updatedAt: 'Just now',
            }
          : course,
      ),
    );
  }

  duplicateCourse(courseId: string): Course | null {
    const source = this.getCourseById(courseId);
    if (!source) return null;

    const newId = `course-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const copy: Course = {
      ...structuredClone(source),
      id: newId,
      title: `${source.title} (Copy)`,
      code: source.code ? `${source.code}-COPY` : undefined,
      status: 'Draft',
      enrolledStudents: 0,
      updatedAt: 'Just now',
    };

    copy.sections = copy.sections.map((section, sIdx) => ({
      ...section,
      id: `${newId}-sec-${sIdx}`,
      lectures: section.lectures.map((lecture, lIdx) => ({
        ...lecture,
        id: `${newId}-lec-${sIdx}-${lIdx}`,
        items: lecture.items.map((item, iIdx) => ({
          ...item,
          id: `${newId}-item-${sIdx}-${lIdx}-${iIdx}`,
        })),
      })),
    }));

    this.coursesState.update((list) => [copy, ...list]);
    return copy;
  }

  toggleCourseStatus(courseId: string): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              status:
                course.status === 'Draft' || course.status === 'Archived'
                  ? 'Published'
                  : 'Archived',
              updatedAt: 'Just now',
            }
          : course,
      ),
    );
  }

  deleteCourse(courseId: string): void {
    this.coursesState.update((list) => list.filter((course) => course.id !== courseId));
  }

  addSection(courseId: string, title: string): Section | null {
    const cleanTitle = title.trim();
    if (!cleanTitle) return null;

    const section: Section = {
      id: `${courseId}-sec-${Date.now()}`,
      title: cleanTitle,
      lectures: [],
    };

    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? { ...course, sections: [...course.sections, section], updatedAt: 'Just now' }
          : course,
      ),
    );

    return section;
  }

  updateSection(courseId: string, sectionId: string, title: string): boolean {
    const cleanTitle = title.trim();
    if (!cleanTitle) return false;

    let updated = false;
    this.coursesState.update((list) =>
      list.map((course) => {
        if (course.id !== courseId) return course;

        const sections = course.sections.map((section) => {
          if (section.id !== sectionId) return section;
          updated = true;
          return { ...section, title: cleanTitle };
        });

        return updated ? { ...course, sections, updatedAt: 'Just now' } : course;
      }),
    );

    return updated;
  }

  deleteSection(courseId: string, sectionId: string): boolean {
    let deleted = false;
    this.coursesState.update((list) =>
      list.map((course) => {
        if (course.id !== courseId) return course;
        const sections = course.sections.filter((section) => section.id !== sectionId);
        deleted = sections.length !== course.sections.length;
        return deleted ? { ...course, sections, updatedAt: 'Just now' } : course;
      }),
    );
    return deleted;
  }

  addLecture(courseId: string, sectionId: string, input: CreateLectureInput): Lecture | null {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) return null;

    const lecture: Lecture = {
      id: `${courseId}-lec-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      title: cleanTitle,
      description:
        input.description.trim() ||
        `A complete walkthrough of ${cleanTitle.toLowerCase()} with worked examples and practice.`,
      publishedAt: new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: '2-digit',
        year: 'numeric',
      }),
      duration: '0m',
      price: input.price,
      items: [],
    };

    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) =>
                section.id === sectionId
                  ? { ...section, lectures: [...section.lectures, lecture] }
                  : section,
              ),
            }
          : course,
      ),
    );

    return lecture;
  }

  updateLecture(
    courseId: string,
    sectionId: string,
    lectureId: string,
    input: CreateLectureInput,
  ): boolean {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) return false;

    let updated = false;
    this.coursesState.update((list) =>
      list.map((course) => {
        if (course.id !== courseId) return course;

        const sections = course.sections.map((section) => {
          if (section.id !== sectionId) return section;
          const lectures = section.lectures.map((lecture) => {
            if (lecture.id !== lectureId) return lecture;
            updated = true;
            return {
              ...lecture,
              title: cleanTitle,
              description:
                input.description.trim() ||
                `A complete walkthrough of ${cleanTitle.toLowerCase()} with worked examples and practice.`,
              price: input.price,
            };
          });
          return updated ? { ...section, lectures } : section;
        });

        return updated ? { ...course, sections, updatedAt: 'Just now' } : course;
      }),
    );

    return updated;
  }

  deleteLecture(courseId: string, sectionId: string, lectureId: string): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) =>
                section.id === sectionId
                  ? {
                      ...section,
                      lectures: section.lectures.filter((lec) => lec.id !== lectureId),
                    }
                  : section,
              ),
            }
          : course,
      ),
    );
  }

  addLessonItem(
    courseId: string,
    lectureId: string,
    input: CreateLessonItemInput,
  ): LessonItem | null {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) return null;

    const item: LessonItem = {
      id: `${lectureId}-item-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      type: input.type,
      title: cleanTitle,
      duration: Math.max(1, Math.round(input.duration || 10)),
      videoId:
        input.type === 'video' ? input.videoId?.trim() || 'bka20Q9TN6M' : input.videoId?.trim(),
      fileUrl: input.fileUrl?.trim() || undefined,
      description: input.description?.trim() || undefined,
      fileName: input.fileName?.trim() || undefined,
      fileSize: input.fileSize?.trim() || undefined,
      articleContent: input.articleContent?.trim() || undefined,
      questionCount: input.questionCount,
      passScore: input.passScore,
      status: input.status ?? 'Published',
    };

    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) => ({
                ...section,
                lectures: section.lectures.map((lecture) => {
                  if (lecture.id !== lectureId) return lecture;
                  const items = [...lecture.items, item];
                  return {
                    ...lecture,
                    items,
                    duration: this.formatDuration(items),
                  };
                }),
              })),
            }
          : course,
      ),
    );

    return item;
  }

  updateLessonItem(
    courseId: string,
    lectureId: string,
    itemId: string,
    patch: Partial<CreateLessonItemInput>,
  ): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) => ({
                ...section,
                lectures: section.lectures.map((lecture) => {
                  if (lecture.id !== lectureId) return lecture;
                  const items = lecture.items.map((item) =>
                    item.id === itemId
                      ? {
                          ...item,
                          ...patch,
                          title: patch.title !== undefined ? patch.title.trim() : item.title,
                          fileUrl:
                            patch.fileUrl !== undefined
                              ? patch.fileUrl.trim() || undefined
                              : patch.type !== undefined && patch.type !== item.type
                                ? undefined
                                : item.fileUrl,
                          duration:
                            patch.duration !== undefined
                              ? Math.max(1, Math.round(patch.duration))
                              : item.duration,
                        }
                      : item,
                  );
                  return {
                    ...lecture,
                    items,
                    duration: this.formatDuration(items),
                  };
                }),
              })),
            }
          : course,
      ),
    );
  }

  toggleLessonItemStatus(courseId: string, lectureId: string, itemId: string): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) => ({
                ...section,
                lectures: section.lectures.map((lecture) => {
                  if (lecture.id !== lectureId) return lecture;
                  return {
                    ...lecture,
                    items: lecture.items.map((item) =>
                      item.id === itemId
                        ? { ...item, status: item.status === 'Draft' ? 'Published' : 'Draft' }
                        : item,
                    ),
                  };
                }),
              })),
            }
          : course,
      ),
    );
  }

  moveLessonItem(
    courseId: string,
    lectureId: string,
    itemId: string,
    direction: 'up' | 'down',
  ): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) => ({
                ...section,
                lectures: section.lectures.map((lecture) => {
                  if (lecture.id !== lectureId) return lecture;
                  const index = lecture.items.findIndex((entry) => entry.id === itemId);
                  if (index === -1) return lecture;
                  const targetIndex = direction === 'up' ? index - 1 : index + 1;
                  if (targetIndex < 0 || targetIndex >= lecture.items.length) return lecture;
                  const items = [...lecture.items];
                  const [moved] = items.splice(index, 1);
                  items.splice(targetIndex, 0, moved);
                  return { ...lecture, items };
                }),
              })),
            }
          : course,
      ),
    );
  }

  removeLessonItem(courseId: string, lectureId: string, itemId: string): void {
    this.coursesState.update((list) =>
      list.map((course) =>
        course.id === courseId
          ? {
              ...course,
              updatedAt: 'Just now',
              sections: course.sections.map((section) => ({
                ...section,
                lectures: section.lectures.map((lecture) => {
                  if (lecture.id !== lectureId) return lecture;
                  const items = lecture.items.filter((entry) => entry.id !== itemId);
                  return {
                    ...lecture,
                    items,
                    duration: this.formatDuration(items),
                  };
                }),
              })),
            }
          : course,
      ),
    );
  }

  private formatDuration(items: LessonItem[]): string {
    const totalMinutes = items.reduce((sum, entry) => sum + entry.duration, 0);
    if (!totalMinutes) return '0m';

    const hours = Math.floor(totalMinutes / 60);
    const rest = totalMinutes % 60;
    return hours ? `${hours}h ${rest}m` : `${rest}m`;
  }
}
