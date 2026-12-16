import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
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

  it('starts with no seeded courses, assessments, submissions, or progress', () => {
    expect(courseService.courses()).toEqual([]);
    expect(portalService.assessments()).toEqual([]);
    expect(portalService.submissions()).toEqual([]);
    expect(portalService.studentProgress()).toEqual([]);
    expect(portalService.pendingSubmissionsCount()).toBe(0);
    expect(portalService.averageCompletion()).toBe(0);
    expect(portalService.atRiskCount()).toBe(0);
  });

  it('derives grade track counts from loaded courses', () => {
    const initial = portalService.getGradeById('sec-3');
    expect(initial?.courseCount).toBe(0);

    courseService.createCourse({
      title: 'Calculus II',
      subject: 'Mathematics',
      year: '3rd Secondary',
      instructor: 'Dr. Maya Hassan',
      description: 'Integration techniques and series.',
      image: '',
    });

    expect(portalService.getGradeById('sec-3')?.courseCount).toBe(1);
    expect(portalService.getCoursesByGradeId('sec-3').map((course) => course.title)).toEqual([
      'Calculus II',
    ]);
  });
});
