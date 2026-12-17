import { ApiLessonDetail, ApiSection } from './api/course-api.models';
import { toCurriculum } from './curriculum';

function lesson(overrides: Partial<ApiLessonDetail>): ApiLessonDetail {
  return {
    id: 'l-1',
    name: 'Lesson',
    description: '',
    type: 'TUTORIAL',
    sectionId: 'sec-1',
    sectionName: 'Section 1',
    position: 1,
    materialId: null,
    courseId: 'c-1',
    objectKey: null,
    url: null,
    contentType: null,
    sizeBytes: null,
    ...overrides,
  };
}

describe('toCurriculum', () => {
  it('preserves backend section ordering, empty sections, and lesson ordering', () => {
    const apiSections: ApiSection[] = [
      { id: 'sec-2', courseId: 'c-1', name: 'Second Unit', position: 2 },
      { id: 'sec-1', courseId: 'c-1', name: 'First Unit', position: 1 },
      { id: 'sec-3', courseId: 'c-1', name: 'Upcoming Unit', position: 3 },
    ];
    const lessons: ApiLessonDetail[] = [
      lesson({ id: 'l-2', name: 'Part B', sectionId: 'sec-1', sectionName: 'First Unit', position: 2 }),
      lesson({ id: 'l-3', name: 'Unit 2 Lesson', sectionId: 'sec-2', sectionName: 'Second Unit', position: 1 }),
      lesson({ id: 'l-1', name: 'Part A', sectionId: 'sec-1', sectionName: 'First Unit', position: 1 }),
    ];

    const result = toCurriculum(lessons, apiSections);

    expect(result.map((s) => s.id)).toEqual(['sec-1', 'sec-2', 'sec-3']);
    expect(result.map((s) => s.name)).toEqual(['First Unit', 'Second Unit', 'Upcoming Unit']);
    expect(result[0].lessons.map((l) => l.id)).toEqual(['l-1', 'l-2']);
    expect(result[1].lessons.map((l) => l.id)).toEqual(['l-3']);
    expect(result[2].lessons).toEqual([]);
  });
});
