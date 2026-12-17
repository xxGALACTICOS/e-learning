import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toCourseWithLessonsViewModel } from '../../../courses/api/course-api.mapper';
import { ApiCourseWithLessons, ApiLessonDetail, ApiSection } from '../../../courses/api/course-api.models';
import { CourseService } from '../../../courses/services/course.service';
import { QuizService } from '../../../quiz/services/quiz.service';
import { LessonItemEditorPage } from './lesson-item-editor-page';

class DestinationPage {}

const editorRoutes = [
  {
    path: 'courses/:courseId/sections/:sectionId/lessons/new/:type',
    component: LessonItemEditorPage,
  },
  {
    path: 'courses/:courseId/sections/:sectionId/lessons/:lessonId/edit',
    component: LessonItemEditorPage,
  },
  {
    path: 'courses/:courseId',
    component: DestinationPage,
  },
  {
    path: 'instructor-portal/courses/:courseId',
    component: DestinationPage,
  },
];

function apiLesson(
  id: string,
  name: string,
  sectionName: string,
  position: number,
  type: ApiLessonDetail['type'] = 'TUTORIAL',
): ApiLessonDetail {
  return {
    id,
    name,
    description: name,
    type,
    sectionId: `section-${sectionName.toLowerCase().replace(/\s+/g, '-')}`,
    sectionName,
    position,
    materialId: null,
    courseId: 'course-1',
    objectKey: null,
    url: null,
    contentType: null,
    sizeBytes: null,
  };
}

function apiCourse(lessons: ApiLessonDetail[] = [], sections?: ApiSection[]): ApiCourseWithLessons {
  const mappedSections = sections ?? [...new Map(lessons.map((lesson) => [lesson.sectionId, {
    id: lesson.sectionId, courseId: 'course-1', name: lesson.sectionName, position: 1,
  }])).values()];
  return {
    id: 'course-1',
    name: 'Algebra',
    description: 'Foundations',
    grade: 'SEC_3',
    price: 100,
    coverImage: null,
    subject: 'Mathematics',
    sections: mappedSections,
    lessons,
  };
}

describe('LessonItemEditorPage lesson creation lifecycle', () => {
  let cache: CourseService;
  let quizService: QuizService;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonItemEditorPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(editorRoutes)],
    }).compileComponents();
    cache = TestBed.inject(CourseService);
    quizService = TestBed.inject(QuizService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, LessonItemEditorPage);
    return { harness, component: harness.routeDebugElement!.componentInstance as LessonItemEditorPage };
  }

  function flushCourse(lessons: ApiLessonDetail[] = []) {
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse(lessons));
  }

  it('opens a new tutorial editor in an existing section with only a course GET', async () => {
    const lessons = [apiLesson('lesson-1', 'Existing lesson', 'Week 1', 1)];
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse(lessons)));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-week-1/lessons/new/tutorial',
    );
    const courseGet = http.expectOne('/api/v1/courses/course-1');
    expect(courseGet.request.method).toBe('GET');
    courseGet.flush(apiCourse(lessons));
    harness.detectChanges();

    expect(component.viewState()).toBe('ready-create');
    expect(component.section()!.title).toBe('Week 1');
    expect(component.existingItem()).toBeNull();
    expect(component.form.controls.title.value).toBe('');
    expect(harness.routeNativeElement!.textContent).not.toContain('could not be found');
    http.expectNone('/api/v1/courses/course-1/lessons/lesson-1');
  });

  it('opens a new lesson editor in a newly created empty section', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-new/lessons/new/article',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [
      { id: 'section-new', courseId: 'course-1', name: 'New Topics', position: 1 },
    ]));
    harness.detectChanges();
    harness.detectChanges();

    expect(component.viewState()).toBe('ready-create');
    expect(component.section()!.title).toBe('New Topics');
    expect(harness.routeNativeElement!.textContent).toContain('New article');
    expect(harness.routeNativeElement!.textContent).not.toContain('could not be found');
    http.expectNone('/api/v1/courses/course-1/lessons');
  });

  it('creates a lesson in a section whose name contains spaces', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-algebra-basics/lessons/new/tutorial',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-algebra-basics', courseId: 'course-1', name: 'Algebra basics', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    expect(component.sectionId()).toBe('section-algebra-basics');
    expect(component.viewState()).toBe('ready-create');
    component.form.controls.title.setValue('Introduction');
    component.form.controls.videoLink.setValue('https://www.youtube.com/watch?v=abcdefghijk');
    component.save();

    const create = http.expectOne('/api/v1/courses/course-1/lessons');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      name: 'Introduction',
      sectionId: 'section-algebra-basics',
      position: 1,
      type: 'TUTORIAL',
    });
    create.flush({ id: 'lesson-2' });
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('edits an existing lesson by fetching it with its lesson id', async () => {
    const lessons = [apiLesson('lesson-1', 'Existing lesson', 'Week 1', 1)];
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse(lessons)));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-week-1/lessons/lesson-1/edit',
    );
    expect(component.viewState()).toBe('loading-course');
    flushCourse(lessons);
    harness.detectChanges();
    harness.detectChanges();

    expect(component.viewState()).toBe('loading-lesson');
    const lessonGet = http.expectOne('/api/v1/courses/course-1/lessons/lesson-1');
    expect(lessonGet.request.method).toBe('GET');
    lessonGet.flush(apiLesson('lesson-1', 'Existing lesson', 'Week 1', 1));
    harness.detectChanges();

    expect(component.viewState()).toBe('ready-edit');
    expect(component.form.controls.title.value).toBe('Existing lesson');
    component.form.controls.title.setValue('Renamed lesson');
    component.form.controls.videoLink.setValue('https://www.youtube.com/watch?v=abcdefghijk');
    component.save();

    const patch = http.expectOne('/api/v1/courses/course-1/lessons/lesson-1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toMatchObject({ name: 'Renamed lesson', sectionId: 'section-week-1', position: 1 });
    patch.flush(apiLesson('lesson-1', 'Renamed lesson', 'Week 1', 1));
    const replaceMaterial = http.expectOne('/api/v1/courses/course-1/lessons/lesson-1/material');
    expect(replaceMaterial.request.method).toBe('PATCH');
    expect(replaceMaterial.request.body.url).toContain('abcdefghijk');
    replaceMaterial.flush(apiLesson('lesson-1', 'Renamed lesson', 'Week 1', 1));
  });

  it('opens a new lesson route directly after a page refresh with an empty cache', async () => {
    const { harness, component } = await open(
      '/courses/course-1/sections/section-fresh/lessons/new/homework',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-fresh', courseId: 'course-1', name: 'Fresh Section', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    expect(component.viewState()).toBe('ready-create');
    expect(component.section()!.title).toBe('Fresh Section');
    expect(component.existingItem()).toBeNull();
    expect(harness.routeNativeElement!.textContent).not.toContain('could not be found');
  });

  it('waits for an asynchronous course GET before showing any not-found state', async () => {
    const { harness, component } = await open(
      '/courses/course-1/sections/section-week-1/lessons/new/tutorial',
    );
    harness.detectChanges();

    expect(component.viewState()).toBe('loading-course');
    expect(harness.routeNativeElement!.textContent).toContain('Loading lesson details');
    expect(harness.routeNativeElement!.textContent).not.toContain('could not be found');

    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-week-1', courseId: 'course-1', name: 'Week 1', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();
    expect(component.viewState()).toBe('ready-create');
  });

  it('creates a quiz through the dedicated quiz endpoint', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-quiz/lessons/new/quiz',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-quiz', courseId: 'course-1', name: 'Quiz Section', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    const question = quizService.questions()[0];
    quizService.updatePrompt(question.id, 'What is 2 + 2?');
    quizService.updateChoiceText(question.id, question.choices[0].id, '4');
    quizService.setCorrectChoice(question.id, question.choices[0].id);
    quizService.updateChoiceText(question.id, question.choices[1].id, '3');
    quizService.updateChoiceText(question.id, question.choices[2].id, '5');
    quizService.updateChoiceText(question.id, question.choices[3].id, '6');
    component.form.controls.title.setValue('Checkpoint quiz');
    component.save();

    const create = http.expectOne('/api/v1/courses/course-1/quizzes');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      name: 'Checkpoint quiz',
      sectionId: 'section-quiz',
      position: 1,
    });
    expect(create.request.body.questions[0]).toMatchObject({
      question: 'What is 2 + 2?',
      correctAnswer: '4',
    });
    create.flush({ id: 'quiz-1', lessonId: 'lesson-2', courseId: 'course-1', name: 'Checkpoint quiz', questions: [] });
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('creates an attachment lesson through the presigned upload workflow', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-files/lessons/new/attachment',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-files', courseId: 'course-1', name: 'Files', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    component.form.controls.title.setValue('Notes');
    component.acceptPdfFile(new File(['pdf'], 'notes.pdf', { type: 'application/pdf' }));
    component.save();

    const intent = http.expectOne('/api/v1/uploads');
    expect(intent.request.method).toBe('POST');
    expect(intent.request.headers.get('Idempotency-Key')).toBeTruthy();
    expect(intent.request.body).toMatchObject({
      sectionId: 'section-files',
      position: 1,
      type: 'ATTACHMENT',
      lessonName: 'Notes',
    });
    intent.flush({
      presignedUrl: 'https://s3.example/upload',
      objectKey: 'courses/course-1/notes.pdf',
      method: 'PUT',
      expiresInSeconds: 900,
      requiredHeaders: {},
      replayed: false,
    });
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://s3.example/upload',
      expect.objectContaining({ method: 'PUT' }),
    );
    expect(harness.routeNativeElement).toBeTruthy();
  });

  it('creates a homework lesson through the presigned upload workflow', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-assignments/lessons/new/homework',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-assignments', courseId: 'course-1', name: 'Assignments', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    component.form.controls.title.setValue('Problem set');
    component.homeworkFile.set(new File(['pdf'], 'homework.pdf', { type: 'application/pdf' }));
    component.save();

    const intent = http.expectOne('/api/v1/uploads');
    expect(intent.request.body).toMatchObject({
      sectionId: 'section-assignments',
      type: 'HOMEWORK',
      lessonName: 'Problem set',
      position: 1,
    });
    intent.flush({
      presignedUrl: 'https://s3.example/homework',
      objectKey: 'courses/course-1/homework.pdf',
      method: 'PUT',
      expiresInSeconds: 900,
      requiredHeaders: {},
      replayed: false,
    });
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('shows a proper not-found message when editing a lesson that no longer exists', async () => {
    cache.upsertCourse(toCourseWithLessonsViewModel(apiCourse()));

    const { harness, component } = await open(
      '/courses/course-1/sections/section-week-1/lessons/missing/edit',
    );
    http.expectOne('/api/v1/courses/course-1').flush(apiCourse([], [{ id: 'section-week-1', courseId: 'course-1', name: 'Week 1', position: 1 }]));
    harness.detectChanges();
    harness.detectChanges();

    http
      .expectOne('/api/v1/courses/course-1/lessons/missing')
      .flush({ status: 404, error: 'Not Found' }, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();

    expect(component.viewState()).toBe('lesson-not-found');
    expect(harness.routeNativeElement!.textContent).toContain('This lesson could not be found');
  });
});
