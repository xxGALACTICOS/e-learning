import { TestBed } from '@angular/core/testing';
import { CourseService } from '../../courses/services/course.service';
import { InstructorPortalService } from './instructor-portal.service';

describe('InstructorPortalService', () => {
  let courseService: CourseService;
  let portalService: InstructorPortalService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    courseService = TestBed.inject(CourseService);
    portalService = TestBed.inject(InstructorPortalService);
  });

  it('creates courses, sections, lectures, and learning materials/quizzes', () => {
    const initialCount = courseService.courses().length;

    const created = courseService.createCourse({
      title: 'Calculus II',
      subject: 'Mathematics',
      year: '3rd Secondary',
      instructor: 'Dr. Maya Hassan',
      description: 'Integration techniques and series.',
      image: 'https://example.com/cover.jpg',
    });

    expect(courseService.courses().length).toBe(initialCount + 1);
    expect(created.sections.length).toBe(1);
    expect(courseService.publishedCourses().some((course) => course.id === created.id)).toBe(true);
    courseService.toggleCourseStatus(created.id);
    expect(courseService.getCourseById(created.id)?.status).toBe('Archived');
    expect(courseService.publishedCourses().some((course) => course.id === created.id)).toBe(false);
    courseService.toggleCourseStatus(created.id);
    expect(courseService.getCourseById(created.id)?.status).toBe('Published');
    expect(courseService.publishedCourses().some((course) => course.id === created.id)).toBe(true);

    const section = courseService.addSection(created.id, 'Integration Basics');
    expect(section).toBeTruthy();
    expect(courseService.updateSection(created.id, section!.id, 'Integration Techniques')).toBe(
      true,
    );
    expect(courseService.updateSection(created.id, section!.id, '  ')).toBe(false);

    const lessonContainer = section!.lectures[0];
    expect(lessonContainer).toBeTruthy();

    const material = courseService.addLessonItem(created.id, lessonContainer.id, {
      type: 'video',
      title: 'Power rule in reverse',
      duration: 18,
    });
    const quiz = courseService.addLessonItem(created.id, lessonContainer.id, {
      type: 'quiz',
      title: 'Antiderivatives checkpoint',
      duration: 12,
    });
    const pdf = courseService.addLessonItem(created.id, lessonContainer.id, {
      type: 'pdf',
      title: 'Integration formula sheet',
      duration: 8,
      fileUrl: 'https://example.com/integration.pdf',
      fileName: 'Integration formulas.pdf',
      status: 'Draft',
    });

    expect(material?.type).toBe('video');
    expect(quiz?.type).toBe('quiz');
    expect(pdf).toMatchObject({
      fileUrl: 'https://example.com/integration.pdf',
      fileName: 'Integration formulas.pdf',
      status: 'Draft',
    });

    const updatedCourse = courseService.getCourseById(created.id);
    const updatedSection = updatedCourse?.sections[1];
    const updatedLessons = updatedSection?.lectures[0].items ?? [];
    expect(updatedSection?.title).toBe('Integration Techniques');
    expect(updatedLessons.length).toBe(3);

    courseService.updateLessonItem(created.id, lessonContainer.id, material!.id, { title: 'Power rule' });
    courseService.toggleLessonItemStatus(created.id, lessonContainer.id, material!.id);
    expect(
      courseService
        .getCourseById(created.id)
        ?.sections[1].lectures[0].items.find((item) => item.id === material!.id),
    ).toMatchObject({ title: 'Power rule', status: 'Draft' });

    expect(courseService.deleteSection(created.id, section!.id)).toBe(true);
    expect(courseService.deleteSection(created.id, section!.id)).toBe(false);
    expect(courseService.getCourseById(created.id)?.sections).toHaveLength(1);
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
