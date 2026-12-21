import { describe, expect, it } from 'vitest';
import { toApiGrade, toCourseViewModel, toCourseWithLessonsViewModel } from './course-api.mapper';
import { ApiCourse, ApiCourseWithLessons } from './course-api.models';

const course: ApiCourse = {
  id: 'course-1',
  name: 'Algebra',
  description: 'Foundations',
  grade: 'SEC_3',
  price: 150,
  coverImage: 'https://example.com/algebra.jpg',
  subject: 'Mathematics',
};

describe('course API mapper', () => {
  it('maps backend grade enums and course fields to the UI model', () => {
    expect(toApiGrade('3rd Secondary')).toBe('SEC_3');
    expect(toApiGrade('الثالث الثانوي')).toBe('SEC_3');
    expect(toCourseViewModel(course)).toMatchObject({
      id: 'course-1',
      title: 'Algebra',
      description: 'Foundations',
      year: 'الثالث الثانوي',
      image: 'https://example.com/algebra.jpg',
      price: 150,
      subject: 'Mathematics',
      sections: [],
    });
  });

  it('groups lessons by section ID and preserves section/lesson order', () => {
    const response: ApiCourseWithLessons = {
      ...course,
      sections: [
        { id: 'section-week-1', courseId: 'course-1', name: 'Week 1', position: 1 },
        { id: 'section-week-2', courseId: 'course-1', name: 'Week 2', position: 2 },
      ],
      lessons: [
        {
          id: 'lesson-2',
          name: 'Second topic',
          description: 'Second',
          type: 'ATTACHMENT',
          sectionId: 'section-week-1',
          sectionName: 'Week 1',
          position: 2,
          materialId: 'material-2',
          courseId: 'course-1',
          objectKey: 'course/second.pdf',
          url: null,
          contentType: 'application/pdf',
          sizeBytes: 2048,
        },
        {
          id: 'lesson-1',
          name: 'First topic',
          description: 'First',
          type: 'TUTORIAL',
          sectionId: 'section-week-1',
          sectionName: 'Week 1',
          position: 1,
          materialId: 'material-1',
          courseId: 'course-1',
          objectKey: null,
          url: 'https://youtu.be/abcdefghijk',
          contentType: 'video/youtube',
          sizeBytes: null,
        },
        {
          id: 'lesson-3',
          name: 'Homework',
          description: 'Submit your work',
          type: 'HOMEWORK',
          sectionId: 'section-week-2',
          sectionName: 'Week 2',
          position: 1,
          materialId: 'material-3',
          courseId: 'course-1',
          objectKey: 'course/homework.pdf',
          url: null,
          contentType: 'application/pdf',
          sizeBytes: 4096,
        },
      ],
    };

    const mapped = toCourseWithLessonsViewModel(response);
    expect(mapped.sections.map((section) => section.title)).toEqual(['Week 1', 'Week 2']);
    expect(mapped.sections[0].lectures[0].items.map((item) => item.id)).toEqual([
      'lesson-1',
      'lesson-2',
    ]);
    expect(mapped.sections[0].lectures[0].items[0]).toMatchObject({
      type: 'video',
      videoId: 'abcdefghijk',
    });
    expect(mapped.sections[0].lectures[0].items[1].type).toBe('pdf');
    expect(mapped.sections[1].lectures[0].items[0].type).toBe('homework');
  });

  it('rejects unknown grade labels instead of sending invalid enum values', () => {
    expect(() => toApiGrade('University')).toThrow('Unsupported academic grade');
  });
});
