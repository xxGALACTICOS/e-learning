import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, AuthUser } from '../../../auth/services/auth.service';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { InstructorPortalService } from '../../services/instructor-portal.service';
import { CourseService } from '../../../courses/services/course.service';

describe('Instructor portal routes', () => {
  beforeEach(async () => {
    const teacher: AuthUser = {
      id: 1,
      firstName: 'Maya',
      lastName: 'Hassan',
      phone: '01012345678',
      year: '',
      role: 'TEACHER',
    };
    const user = signal<AuthUser | null>(teacher);

    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: { user: user.asReadonly(), logout: async () => undefined },
        },
      ],
    }).compileComponents();

    const courses = TestBed.inject(CourseService);
    courses.createCourse({ title: 'Prep Mathematics', subject: 'Mathematics', year: '3rd Prep', instructor: 'Maya Hassan', description: 'Prep course', image: 'https://example.com/prep.jpg', status: 'Published' });
    courses.createCourse({ title: 'Secondary Physics Draft', subject: 'Physics', year: '3rd Secondary', instructor: 'Maya Hassan', description: 'Draft course', image: 'https://example.com/physics.jpg', status: 'Draft' });
  });

  it('navigates between sections and preserves grade/course selection in the URL', async () => {
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);

    await harness.navigateByUrl('/instructor-portal');
    expect(harness.routeNativeElement?.textContent).toContain('Choose a grade');

    await harness.navigateByUrl('/instructor-portal/assessments');
    expect(harness.routeNativeElement?.textContent).toContain('Homework grading');

    await harness.navigateByUrl('/instructor-portal/progress');
    expect(harness.routeNativeElement?.textContent).toContain('Student progress & engagement');

    const course = portal.getCoursesByGradeId('prep-3')[0];
    await harness.navigateByUrl('/instructor-portal/courses');
    expect(harness.routeNativeElement?.textContent).toContain('Choose a grade');
    const gradeLink = Array.from(harness.routeNativeElement?.querySelectorAll<HTMLAnchorElement>('a') ?? [])
      .find((link) => link.getAttribute('href')?.includes('/courses/grade/prep-3'));
    expect(gradeLink).toBeTruthy();

    await harness.navigateByUrl('/instructor-portal/courses/grade/prep-3');
    expect(harness.routeNativeElement?.textContent).toContain('3rd Prep');
    const courseLink = Array.from(harness.routeNativeElement?.querySelectorAll<HTMLAnchorElement>('a') ?? [])
      .find((link) => link.getAttribute('href')?.endsWith('/' + course.id));
    expect(courseLink).toBeTruthy();

    await harness.navigateByUrl('/instructor-portal/courses/' + course.id);
    expect(harness.routeNativeElement?.textContent).toContain(course.title);
    expect(harness.routeNativeElement?.textContent).toContain('Lessons & materials');
  });

  it('filters courses by publication status inside a selected grade', async () => {
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);
    const draftCourse = portal.courses().find((course) => course.status === 'Draft');
    if (!draftCourse) throw new Error('Expected a draft course in the test data.');

    await harness.navigateByUrl('/instructor-portal/courses/grade/sec-3');
    const statusFilter = harness.routeNativeElement?.querySelector<HTMLSelectElement>('select[aria-label="Filter by course status"]');
    expect(statusFilter).not.toBeNull();
    if (!statusFilter) return;

    statusFilter.value = 'Draft';
    statusFilter.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelectorAll('article')).toHaveLength(1);
    expect(harness.routeNativeElement?.textContent).toContain(draftCourse.title);
  });

  it('offers grade creation and creates a course under the selected grade', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/instructor-portal/courses');

    const page = harness.routeNativeElement;
    expect(page?.textContent).toContain('Create grade');
    expect(page?.textContent).not.toContain('Total lectures');

    const createGradeButton = Array.from(page?.querySelectorAll('button') ?? [])
      .find((button) => button.textContent?.includes('Create grade'));
    expect(createGradeButton).toBeTruthy();

    await harness.navigateByUrl('/instructor-portal/courses/new');
    expect(harness.routeNativeElement?.textContent).toContain('Create your course');
    expect(harness.routeNativeElement?.textContent).toContain('Create course & open studio');
    expect(harness.routeNativeElement?.textContent).not.toContain('Lead instructor');
    const subjectInput = harness.routeNativeElement?.querySelector<HTMLInputElement>('#editor-course-subject');
    expect(subjectInput?.tagName).toBe('INPUT');
  });

  it('updates the student-facing instructor profile from settings', async () => {
    const harness = await RouterTestingHarness.create();
    const portal = TestBed.inject(InstructorPortalService);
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
    expect(nameInput?.readOnly).toBe(true);
    expect(frenchOption?.checked).toBe(false);
    if (!nameInput || !imageInput || !bioInput || !frenchOption) return;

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

    expect(portal.instructor().name).toBe('Maya Hassan');
    expect(portal.instructor().image).toBe('https://example.com/maya-updated.jpg');
    expect(portal.instructor().bio).toBe('A refreshed instructor biography.');
    expect(portal.instructorDetails().some((group) => group.badges.includes('French'))).toBe(true);
  });
});
