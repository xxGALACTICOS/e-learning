import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { toCourseWithLessonsViewModel } from '../../courses/api/course-api.mapper';
import { CourseService } from '../../courses/services/course.service';
import { InstructorPortalService } from './instructor-portal.service';

describe('InstructorPortalService', () => {
  let courseService: CourseService;
  let portalService: InstructorPortalService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    courseService = TestBed.inject(CourseService);
    portalService = TestBed.inject(InstructorPortalService);
  });

  it('derives grade summaries and assessments from API-synced courses in the store cache', () => {
    const syncedCourse = toCourseWithLessonsViewModel({
      id: 'course-api-1',
      name: 'Calculus II',
      description: 'Integration techniques and series.',
      grade: 'SEC_3',
      price: 300,
      coverImage: 'https://example.com/cover.jpg',
      subject: 'Mathematics',
      sections: [
        { id: 'sec-1', courseId: 'course-api-1', name: 'Integration Basics', position: 1 },
      ],
      lessons: [
        {
          id: 'l-1',
          name: 'Power rule in reverse',
          description: 'Video',
          type: 'TUTORIAL',
          sectionId: 'sec-1',
          sectionName: 'Integration Basics',
          position: 1,
          materialId: 'm-1',
          courseId: 'course-api-1',
          objectKey: null,
          url: 'https://youtube.com/watch?v=abc12345678',
          contentType: 'video/youtube',
          sizeBytes: null,
        },
        {
          id: 'l-2',
          name: 'Homework 1',
          description: 'Solve problems 1-5',
          type: 'HOMEWORK',
          sectionId: 'sec-1',
          sectionName: 'Integration Basics',
          position: 2,
          materialId: 'm-2',
          courseId: 'course-api-1',
          objectKey: 'courses/course-api-1/hw.pdf',
          url: null,
          contentType: 'application/pdf',
          sizeBytes: 2048,
        },
      ],
    });

    courseService.upsertCourse(syncedCourse);

    expect(portalService.courses().some((course) => course.id === 'course-api-1')).toBe(true);
    expect(portalService.getCoursesByGradeId('sec-3').map((c) => c.id)).toContain('course-api-1');
    expect(portalService.assessments().map((a) => a.id)).toEqual(['l-2']);
    expect(portalService.totalMaterialCount()).toBe(2);
  });

  it('does not seed mock assessments or student submissions', () => {
    expect(portalService.assessments()).toEqual([]);
    expect(portalService.submissions()).toEqual([]);
    expect(portalService.pendingSubmissionsCount()).toBe(0);
  });

  it('does not seed mock student progress or engagement metrics', () => {
    expect(portalService.studentProgress()).toEqual([]);
    expect(portalService.averageCompletion()).toBe(0);
    expect(portalService.atRiskCount()).toBe(0);
  });

  it('adds a grade track and rejects duplicate names', () => {
    const grade = portalService.addGradeTrack({
      label: 'Additional Test Track',
      code: 'sec-2',
      stage: 'Secondary',
      description: 'Advanced algebra and geometry.',
    });

    expect(grade).toMatchObject({
      label: 'Additional Test Track',
      code: 'SEC-2',
      stage: 'Secondary',
    });
    expect(portalService.getGradeById(grade!.id)?.label).toBe('Additional Test Track');
    expect(
      portalService.addGradeTrack({
        label: 'Additional Test Track',
        code: '',
        stage: 'Secondary',
        description: '',
      }),
    ).toBeNull();
  });
});
