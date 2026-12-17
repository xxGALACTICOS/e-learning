import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CourseService } from '../services/course.service';
import { InstructorCourseStore } from './instructor-course.store';

const emptyCourse = {
  id: 'course-1',
  name: 'Algebra',
  description: 'Foundations',
  grade: 'SEC_3',
  price: 100,
  coverImage: null,
  sections: [],
  lessons: [],
};

describe('InstructorCourseStore', () => {
  let store: InstructorCourseStore;
  let cache: CourseService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(InstructorCourseStore);
    cache = TestBed.inject(CourseService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads persisted empty sections from the backend response', () => {
    store.loadCourse('course-1');
    http.expectOne('/api/v1/courses/course-1').flush({
      ...emptyCourse,
      sections: [{ id: 'section-1', courseId: 'course-1', name: 'Algebra basics', position: 1 }],
    });
    expect(cache.getCourseById('course-1')?.sections.map((section) => section.id)).toEqual(['section-1']);
    expect(cache.getCourseById('course-1')?.sections.map((section) => section.title)).toEqual(['Algebra basics']);
  });

  it('groups persisted lessons under their section ID', () => {
    store.loadCourse('course-1');
    http.expectOne('/api/v1/courses/course-1').flush({
      ...emptyCourse,
      sections: [{ id: 'section-1', courseId: 'course-1', name: 'Week 1', position: 1 }],
      lessons: [{
        id: 'lesson-1', name: 'Persisted', description: '', type: 'TUTORIAL',
        sectionId: 'section-1', sectionName: 'Week 1', position: 1, materialId: null, courseId: 'course-1',
      }],
    });
    expect(cache.getCourseById('course-1')?.sections[0].lectures[0].items[0].id).toBe('lesson-1');
  });

  it('exposes loading, ready, not-found and request-failure states per course', () => {
    expect(store.courseState('course-1')).toBe('idle');
    store.loadCourse('course-1');
    expect(store.courseState('course-1')).toBe('loading');
    http.expectOne('/api/v1/courses/course-1').flush({ ...emptyCourse, name: 'Ready course' });
    expect(store.courseState('course-1')).toBe('ready');

    store.loadCourse('missing-course');
    http
      .expectOne('/api/v1/courses/missing-course')
      .flush({ timestamp: 'now', status: 404, error: 'Not Found', path: '/api/v1/courses/missing-course' }, { status: 404, statusText: 'Not Found' });
    expect(store.courseState('missing-course')).toBe('not-found');

    store.loadCourse('failed-course');
    http
      .expectOne('/api/v1/courses/failed-course')
      .flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });
    expect(store.courseState('failed-course')).toBe('error');
  });

  it('does not let a stale GET overwrite a lesson created while it was in flight', () => {
    store.loadCourse('course-1');
    const staleGet = http.expectOne('/api/v1/courses/course-1');

    store.createLesson('course-1', {
      name: 'New lesson',
      description: 'New lesson',
      type: 'TUTORIAL',
      sectionId: 'section-1',
      position: 1,
    }).subscribe();
    http.expectOne('/api/v1/courses/course-1/lessons').flush({ id: 'lesson-1' });

    staleGet.flush(emptyCourse);
    expect(store.courseState('course-1')).toBe('loading');
    expect(cache.getCourseById('course-1')).toBeUndefined();

    store.loadCourse('course-1');
    expect(store.courseState('course-1')).toBe('loading');
    http.expectOne('/api/v1/courses/course-1').flush(emptyCourse);
    expect(store.courseState('course-1')).toBe('ready');
  });

  it('persists publication status transitions via PATCH /api/v1/courses/:id/status', () => {
    store.loadCourse('course-1');
    http.expectOne('/api/v1/courses/course-1').flush({ ...emptyCourse, status: 'DRAFT' });
    expect(cache.getCourseById('course-1')?.status).toBe('Draft');

    let updatedStatus: string | undefined;
    store.updateCourseStatus('course-1', 'Published').subscribe((c) => (updatedStatus = c.status));
    const req = http.expectOne('/api/v1/courses/course-1/status');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'PUBLISHED' });
    req.flush({ ...emptyCourse, status: 'PUBLISHED' });

    expect(updatedStatus).toBe('Published');
    expect(cache.getCourseById('course-1')?.status).toBe('Published');
  });
});
