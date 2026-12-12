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

    const lecture = courseService.addLecture(created.id, section!.id, {
      title: 'Antiderivatives',
      description: 'Core rules',
      price: 60,
    });
    expect(lecture).toBeTruthy();
    expect(
      courseService.updateLecture(created.id, section!.id, lecture!.id, {
        title: 'Antiderivative Rules',
        description: 'Core rules and examples',
        price: null,
      }),
    ).toBe(true);

    const material = courseService.addLessonItem(created.id, lecture!.id, {
      type: 'video',
      title: 'Power rule in reverse',
      duration: 18,
    });
    const quiz = courseService.addLessonItem(created.id, lecture!.id, {
      type: 'quiz',
      title: 'Antiderivatives checkpoint',
      duration: 12,
    });
    const pdf = courseService.addLessonItem(created.id, lecture!.id, {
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
    const updatedLecture = updatedCourse?.sections[1].lectures[0];
    expect(updatedCourse?.sections[1].title).toBe('Integration Techniques');
    expect(updatedLecture?.title).toBe('Antiderivative Rules');
    expect(updatedLecture?.items.length).toBe(3);
    expect(updatedLecture?.duration).toBe('38m');

    courseService.updateLessonItem(created.id, lecture!.id, material!.id, { title: 'Power rule' });
    courseService.toggleLessonItemStatus(created.id, lecture!.id, material!.id);
    expect(
      courseService
        .getCourseById(created.id)
        ?.sections[1].lectures[0].items.find((item) => item.id === material!.id),
    ).toMatchObject({ title: 'Power rule', status: 'Draft' });

    expect(courseService.deleteSection(created.id, section!.id)).toBe(true);
    expect(courseService.deleteSection(created.id, section!.id)).toBe(false);
    expect(courseService.getCourseById(created.id)?.sections).toHaveLength(1);
  });

  it('creates and administers assessments and grades student submissions', () => {
    const pendingBefore = portalService.pendingSubmissionsCount();

    const assessment = portalService.createAssessment({
      courseId: '1',
      title: 'Derivatives Checkpoint',
      type: 'Quiz',
      dueDate: 'Dec 29, 2026',
      durationMinutes: 20,
      maxScore: 25,
      status: 'Draft',
    });

    expect(assessment).toBeTruthy();
    expect(assessment?.status).toBe('Draft');

    const question = portalService.addQuestion(assessment!.id, {
      prompt: 'What is d/dx(x^2)?',
      points: 25,
      options: ['x', '2x', 'x^2'],
      correctOptionIndex: 1,
    });
    expect(question).toBeTruthy();

    portalService.setAssessmentStatus(assessment!.id, 'Published');
    const refreshed = portalService.assessments().find((a) => a.id === assessment!.id);
    expect(refreshed?.status).toBe('Published');
    expect(refreshed?.questions.length).toBe(1);

    const pendingSubmission = portalService.submissions().find((s) => s.status === 'Pending');
    expect(pendingSubmission).toBeTruthy();

    const graded = portalService.gradeSubmission(
      pendingSubmission!.id,
      pendingSubmission!.maxScore - 1,
      'Great work!',
    );
    expect(graded).toBe(true);
    expect(portalService.pendingSubmissionsCount()).toBe(pendingBefore - 1);
  });

  it('exposes student progress and engagement metrics', () => {
    expect(portalService.studentProgress().length).toBeGreaterThan(0);
    expect(portalService.averageCompletion()).toBeGreaterThan(0);
    expect(portalService.atRiskCount()).toBeGreaterThan(0);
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
