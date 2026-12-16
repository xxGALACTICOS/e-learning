import { signal } from '@angular/core';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { AuthService } from '../../../auth/services/auth.service';
import { CourseService } from '../../../courses/services/course.service';
import { InstructorPortalService } from '../../services/instructor-portal.service';

const teacherSession = {
  id: 1,
  firstName: 'Maya',
  lastName: 'Hassan',
  phone: '01000000000',
  year: '',
  role: 'TEACHER' as const,
};

const authStub = {
  user: signal(teacherSession),
  role: signal('TEACHER' as const),
  isLoggedIn: signal(true),
  verifySession: async () => teacherSession,
  homeFor: () => '/instructor-portal',
};

function seedCourses(courseService: CourseService) {
  const prep = courseService.createCourse({
    title: 'Prep Algebra',
    subject: 'Mathematics',
    year: '3rd Prep',
    instructor: 'Maya Hassan',
    description: 'Preparatory algebra and geometry.',
    image: 'https://example.com/prep.jpg',
    status: 'Published',
  });

  const draft = courseService.createCourse({
    title: 'Physics Foundations',
    subject: 'Science',
    year: '3rd Secondary',
    instructor: 'Maya Hassan',
    description: 'Draft course.',
    image: 'https://example.com/draft.jpg',
    status: 'Draft',
  });

  const published = courseService.createCourse({
    title: 'Secondary Calculus',
    subject: 'Mathematics',
    year: '3rd Secondary',
    instructor: 'Maya Hassan',
    description: 'Calculus for secondary students.',
    image: 'https://example.com/calc.jpg',
    status: 'Published',
  });
  const section = published.sections[0];
  const lecture = courseService.addLecture(published.id, section.id, {
    title: 'Limits',
    description: 'Limits and continuity.',
    price: null,
  })!;
  courseService.addLessonItem(published.id, lecture.id, {
    type: 'video',
    title: 'Introduction to limits',
    duration: 12,
  });
  return { prep, draft, published };
}

describe('Instructor portal routes', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
      ],
    }).compileComponents();
  });

  it('navigates between sections and preserves grade/course selection in the URL', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);

    await harness.navigateByUrl('/instructor-portal');
    expect(harness.routeNativeElement?.textContent).toContain('Instructor dashboard');
    expect(harness.routeNativeElement?.textContent).not.toContain(
      'Choose a grade to view and organize its courses.',
    );

    await harness.navigateByUrl('/instructor-portal/assessments');
    expect(harness.routeNativeElement?.textContent).toContain('Homework grading');

    await harness.navigateByUrl('/instructor-portal/progress');
    expect(harness.routeNativeElement?.textContent).toContain('Student progress & engagement');

    await harness.navigateByUrl('/instructor-portal/courses/grade/prep-3');
    expect(harness.routeNativeElement?.textContent).toContain('3rd Prep');

    const course = portal.getCoursesByGradeId('prep-3')[0];
    await harness.navigateByUrl('/instructor-portal/courses');
    const courseList = harness.routeNativeElement?.querySelector('#course-list');
    const manageLink = Array.from(courseList?.querySelectorAll<HTMLAnchorElement>('a') ?? []).find(
      (link) => link.getAttribute('href')?.endsWith(`/${course.id}`),
    );
    expect(manageLink?.textContent).toContain('Manage');
    expect(courseList?.textContent).not.toContain('Preview');
    expect(
      Array.from(courseList?.querySelectorAll('button') ?? []).some(
        (button) => button.textContent?.trim() === 'Published',
      ),
    ).toBe(false);

    await harness.navigateByUrl(`/instructor-portal/courses/${course.id}`);
    expect(harness.routeNativeElement?.textContent).toContain(course.title);
    expect(harness.routeNativeElement?.textContent).toContain('Curriculum');
  });

  it('filters course rows by year without publication status controls', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);
    const targetCourse = portal.courses().find((course) => course.status === 'Draft');
    if (!targetCourse) throw new Error('Expected a draft course in the test data.');

    await harness.navigateByUrl('/instructor-portal/courses');
    expect(harness.routeNativeElement?.textContent).not.toContain('Curriculum builder');

    const yearFilter =
      harness.routeNativeElement?.querySelector<HTMLSelectElement>('#course-year-filter');
    expect(yearFilter).not.toBeNull();
    expect(
      harness.routeNativeElement?.querySelector('#course-status-filter'),
    ).toBeNull();
    if (!yearFilter) return;

    yearFilter.value = targetCourse.year;
    yearFilter.dispatchEvent(new Event('change', { bubbles: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();

    const courseList = harness.routeNativeElement?.querySelector('#course-list');
    const expectedCount = portal.courses().filter((course) => course.year === targetCourse.year).length;
    expect(courseList?.querySelectorAll('article')).toHaveLength(expectedCount);
    expect(courseList?.textContent).toContain(targetCourse.title);
    expect(courseList?.textContent).not.toMatch(/\b(Published|Draft)\b/);
  });

  it('places Add Course in the page header and removes duplicate summary cards', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/instructor-portal/courses');

    const page = harness.routeNativeElement;
    expect(page?.textContent).not.toContain('Total lectures');
    expect(page?.textContent).not.toContain('Materials & quizzes');

    const addCourseLink = page?.querySelector<HTMLAnchorElement>('a[aria-label="Add course"]');
    expect(addCourseLink?.getAttribute('href')).toBe('/instructor-portal/courses/new');

    await harness.navigateByUrl('/instructor-portal/courses/new');
    expect(harness.routeNativeElement?.textContent).toContain('Course details');
    expect(harness.routeNativeElement?.textContent).toContain('Create course');
    expect(harness.routeNativeElement?.textContent).not.toContain('Lead instructor');
    const subjectSelect =
      harness.routeNativeElement?.querySelector<HTMLSelectElement>('#editor-course-subject');
    expect(subjectSelect?.tagName).toBe('SELECT');
    expect(subjectSelect?.options.length).toBeGreaterThan(1);
    const imagePreviewContainer =
      harness.routeNativeElement?.querySelector('#course-image-preview-container');
    expect(imagePreviewContainer?.classList.contains('md:w-1/4')).toBe(true);
    expect(harness.routeNativeElement?.querySelector('#course-image-preview')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#editor-course-status')).toBeNull();

    const imageInput =
      harness.routeNativeElement?.querySelector<HTMLInputElement>('#editor-course-image');
    expect(imageInput?.type).toBe('file');
    expect(imageInput?.accept).toBe('image/*');
    if (!imageInput) return;

    const file = new File(['cover-bytes'], 'cover.png', { type: 'image/png' });
    Object.defineProperty(imageInput, 'files', { value: [file], configurable: true });
    imageInput.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    harness.detectChanges();

    const preview = harness.routeNativeElement?.querySelector('#course-image-preview');
    expect(preview).not.toBeNull();
    expect(preview?.getAttribute('src')).toMatch(/^data:image\/png/);
    expect(harness.routeNativeElement?.querySelector('#course-image-field button')).toBeNull();
  });

  it('opens course folders to view content and exposes add/import actions', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);
    const course = portal
      .courses()
      .find((item) => item.sections.some((section) => section.lectures.some((lecture) => lecture.items.length)));
    if (!course) throw new Error('Expected a course with lessons in the test data.');
    const folder = course.sections.find((section) => section.lectures.some((lecture) => lecture.items.length))!;

    await harness.navigateByUrl(`/instructor-portal/courses/${course.id}`);
    const page = harness.routeNativeElement;
    const folderButton = page?.querySelector<HTMLButtonElement>(
      `button[aria-label="Open folder ${folder.title}"]`,
    );
    expect(folderButton).not.toBeNull();
    folderButton?.click();
    harness.detectChanges();

    expect(page?.textContent).toContain('All folders');
    expect(page?.textContent).toContain('Add lesson');
    expect(page?.textContent).toContain('Import');
    expect(page?.textContent).toContain(folder.lectures[0].items[0].title);

    const importButton = Array.from(page?.querySelectorAll<HTMLButtonElement>('button') ?? []).find(
      (button) => button.textContent?.trim() === 'Import lessons',
    );
    expect(importButton).not.toBeUndefined();
    importButton?.click();
    harness.detectChanges();
    expect(page?.querySelector('#import-lessons-title')?.textContent).toContain('Import lessons');
  });

  it('removes publication status from the course management page and uploads images from device', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);
    const course = portal.courses().find((item) => item.status === 'Published');
    if (!course) throw new Error('Expected a published course in the test data.');

    await harness.navigateByUrl(`/instructor-portal/courses/${course.id}`);
    const page = harness.routeNativeElement;

    expect(page?.querySelector('#editor-course-status')).toBeNull();
    expect(page?.textContent).not.toMatch(/\b(Publication status|Published|Draft)\b/);

    page
      ?.querySelector<HTMLButtonElement>('button[aria-expanded]')
      ?.click();
    harness.detectChanges();

    const editImageInput = page?.querySelector<HTMLInputElement>('#edit-course-image');
    expect(editImageInput?.type).toBe('file');
    expect(editImageInput?.accept).toBe('image/*');
    expect(page?.querySelector<HTMLInputElement>('input[type="url"]')).toBeNull();
  });

  it('updates the student-facing instructor profile from settings', async () => {
    const courseService = TestBed.inject(CourseService);
    seedCourses(courseService);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/instructor-portal/settings');

    const settings = harness.routeNativeElement;
    expect(settings?.textContent).toContain('Profile settings');

    const nameInput = settings?.querySelector<HTMLInputElement>('#profile-name');
    const imageInput = settings?.querySelector<HTMLInputElement>('#profile-image');
    const bioInput = settings?.querySelector<HTMLTextAreaElement>('#profile-bio');
    const frenchOption = Array.from(
      settings?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [],
    ).find((input) => input.parentElement?.textContent?.includes('French'));
    expect(nameInput).not.toBeNull();
    expect(imageInput).not.toBeNull();
    expect(bioInput).not.toBeNull();
    expect(frenchOption?.checked).toBe(false);
    if (!nameInput || !imageInput || !bioInput || !frenchOption) return;

    nameInput.value = 'Dr. Maya Updated';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    imageInput.value = 'https://example.com/maya-updated.jpg';
    imageInput.dispatchEvent(new Event('input', { bubbles: true }));
    bioInput.value = 'A refreshed instructor biography.';
    bioInput.dispatchEvent(new Event('input', { bubbles: true }));
    frenchOption.checked = true;
    frenchOption.dispatchEvent(new Event('change', { bubbles: true }));
    settings
      ?.querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();

    await harness.navigateByUrl('/instructor/maya-hassan');
    const hero = harness.routeNativeElement?.querySelector('app-instructor-hero');
    expect(hero?.querySelector('h1')?.textContent).toContain('Dr. Maya Updated');
    expect(hero?.querySelector('.instructor-photo')?.getAttribute('src')).toBe(
      'https://example.com/maya-updated.jpg',
    );
    expect(hero?.textContent).toContain('French');
  });
});
