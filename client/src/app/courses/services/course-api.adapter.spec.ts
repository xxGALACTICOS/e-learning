import { ApiCourse, ApiLesson } from '../models/course-api.model';
import {
  adaptApiCourse,
  gradeFromYear,
  nextLessonPosition,
  sectionNameFromLectureId,
  subjectFromDisplay,
} from './course-api.adapter';

const course: ApiCourse = {
  id: 'c1',
  name: 'Algebra 101',
  description: 'Foundations',
  grade: 'SEC_1',
  price: 150,
  coverImage: 'https://example.com/cover.png',
  subject: 'MATHEMATICS',
  status: 'PUBLISHED',
  code: 'MAT-S1',
  teacherId: 7,
  instructorName: 'Maya Hassan',
  lessonCount: 4,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-02T10:00:00Z',
};

const lessons: ApiLesson[] = [
  {
    id: 'l1',
    name: 'Video lesson',
    description: 'Intro video',
    type: 'TUTORIAL',
    sectionName: 'Term One',
    position: 1,
    materialId: 'm1',
    courseId: 'c1',
    externalUrl: 'https://www.youtube.com/watch?v=bka20Q9TN6M',
    content: null,
    published: true,
  },
  {
    id: 'l2',
    name: 'Notes PDF',
    description: 'Handout',
    type: 'ATTACHMENT',
    sectionName: 'Term One',
    position: 2,
    materialId: 'm2',
    courseId: 'c1',
    externalUrl: 'https://cdn.example.com/notes.pdf',
    content: null,
    published: false,
  },
  {
    id: 'l3',
    name: 'Reading',
    description: 'Article text',
    type: 'ATTACHMENT',
    sectionName: 'Term Two',
    position: 3,
    materialId: null,
    courseId: 'c1',
    externalUrl: null,
    content: 'Article body',
    published: true,
  },
  {
    id: 'l4',
    name: 'Quiz 1',
    description: 'Quick check',
    type: 'QUIZ',
    sectionName: 'Term Two',
    position: 4,
    materialId: 'q1',
    courseId: 'c1',
    externalUrl: null,
    content: null,
    published: true,
  },
];

describe('course API adapter', () => {
  it('maps an API course and flat lessons into sections and lectures', () => {
    const adapted = adaptApiCourse(course, lessons);

    expect(adapted.title).toBe('Algebra 101');
    expect(adapted.instructor).toBe('Maya Hassan');
    expect(adapted.year).toBe('1st Secondary');
    expect(adapted.subject).toBe('Mathematics');
    expect(adapted.status).toBe('Published');
    expect(adapted.source).toBe('api');
    expect(adapted.sections.map((section) => section.title)).toEqual(['Term One', 'Term Two']);
    expect(adapted.sections[0].lectures[0].id).toBe('lec:Term One');
    expect(adapted.sections[0].lectures[0].items.map((item) => item.type)).toEqual([
      'video',
      'pdf',
    ]);
    expect(adapted.sections[0].lectures[0].items[0].videoId).toBe('bka20Q9TN6M');
    expect(adapted.sections[0].lectures[0].items[1].status).toBe('Draft');
    expect(adapted.sections[1].lectures[0].items.map((item) => item.type)).toEqual([
      'article',
      'quiz',
    ]);
    expect(adapted.sections[1].lectures[0].items[0].articleContent).toBe('Article body');
  });

  it('maps uploaded materials (no external URL) to uploaded video/pdf lessons', () => {
    const uploadedLessons: ApiLesson[] = [
      {
        ...lessons[0],
        id: 'u1',
        type: 'TUTORIAL',
        materialId: 'm-video',
        externalUrl: null,
        content: null,
      },
      {
        ...lessons[1],
        id: 'u2',
        type: 'ATTACHMENT',
        materialId: 'm-pdf',
        externalUrl: null,
        content: null,
      },
    ];
    const adapted = adaptApiCourse(course, uploadedLessons);
    const items = adapted.sections[0].lectures[0].items;
    expect(items[0].type).toBe('video');
    expect(items[0].uploaded).toBe(true);
    expect(items[1].type).toBe('pdf');
    expect(items[1].uploaded).toBe(true);
  });

  it('computes the next global position across sections', () => {
    const adapted = adaptApiCourse(course, lessons);
    expect(nextLessonPosition(adapted)).toBe(5);
  });

  it('parses synthetic lecture ids and maps inputs both ways', () => {
    expect(sectionNameFromLectureId('lec:Term One')).toBe('Term One');
    expect(sectionNameFromLectureId('1-lecture-0')).toBeNull();
    expect(gradeFromYear('3rd Secondary')).toBe('SEC_3');
    expect(gradeFromYear('Unknown year')).toBeNull();
    expect(subjectFromDisplay('Social Studies')).toBe('SOCIAL_STUDIES');
  });
});
