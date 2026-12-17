import { CommonModule } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CourseStatus } from '../../../courses/models/course.model';
import { CourseService, CreateCourseInput } from '../../../courses/services/course.service';
import { InstructorCourseStore } from '../../../courses/api/instructor-course.store';
import { CourseApiService } from '../../../courses/api/course-api.service';
import { ApiQuizPreview } from '../../../courses/api/course-api.models';
import { ACADEMIC_YEARS } from '../../../data/mock-data';
import { LessonEditorType, LessonItem } from '../../../lessons/models/lesson.model';
import { PortalBreadcrumbs } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import type { PortalBreadcrumb } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PortalBreadcrumbs],
  templateUrl: './instructor-course-editor-page.html',
})
export class InstructorCourseEditorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly courseStore = inject(InstructorCourseStore);
  private readonly courseApi = inject(CourseApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly portalService = inject(InstructorPortalService);
  private initializedCourseId: string | null | undefined;

  readonly courseId = toSignal(this.route.paramMap.pipe(map((params) => params.get('courseId'))), {
    initialValue: this.route.snapshot.paramMap.get('courseId'),
  });
  readonly course = computed(() => {
    const id = this.courseId();
    return id ? (this.courseService.getCourseById(id) ?? null) : null;
  });
  readonly isNew = computed(() => this.courseId() === null);
  readonly breadcrumbs = computed<PortalBreadcrumb[]>(() => {
    const items: PortalBreadcrumb[] = [{ label: 'Courses', link: '/instructor-portal/courses' }];
    items.push({ label: this.isNew() ? 'New course' : (this.course()?.title ?? 'Course') });
    return items;
  });
  readonly legacyGrade = computed(() => {
    const id = this.courseId();
    return id && !this.course() ? (this.portalService.getGradeById(id) ?? null) : null;
  });
  readonly years = computed(() => [
    ...new Set([...ACADEMIC_YEARS, ...this.portalService.grades().map((grade) => grade.label)]),
  ]);
  readonly statusMessage = signal<string | null>(null);

  readonly courseForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    year: new FormControl('3rd Secondary', { nonNullable: true, validators: [Validators.required] }),
    instructor: new FormControl('', { nonNullable: true }),
    image: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    status: new FormControl<CourseStatus>('Published', { nonNullable: true }),
    price: new FormControl(0, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
  });

  readonly activeSectionId = signal<string | null>(null);
  readonly showCourseSettings = signal(false);
  readonly activeSection = computed(() => {
    const sections = this.course()?.sections ?? [];
    const selected = sections.find((section) => section.id === this.activeSectionId());
    return selected ?? sections[0] ?? null;
  });

  readonly sectionTitleControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly editingSectionId = signal<string | null>(null);
  readonly lessonPickerSectionId = signal<string | null>(null);
  readonly previewItem = signal<LessonItem | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly previewContentType = signal<string | null>(null);
  readonly previewQuiz = signal<ApiQuizPreview | null>(null);
  readonly previewLoading = signal(false);
  readonly previewError = signal<string | null>(null);
  readonly safePreviewUrl = computed(() => {
    const url = this.previewUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  readonly lessonTypes: { type: LessonEditorType; label: string; description: string }[] = [
    { type: 'quiz', label: 'Quiz', description: 'Create a quiz lesson.' },
    { type: 'video', label: 'Tutorial', description: 'Add a YouTube tutorial or upload a video.' },
    { type: 'article', label: 'Attachment', description: 'Upload a PDF or course attachment.' },
    { type: 'homework', label: 'Homework', description: 'Attach a homework PDF for students.' },
  ];

  constructor() {
    effect(() => {
      const id = this.courseId();
      const course = this.course();
      if (id && !course) return;
      if (this.initializedCourseId === id) return;
      this.initializedCourseId = id;
      if (course) {
        this.showCourseSettings.set(false);
        if (!this.activeSectionId() || !course.sections.some((section) => section.id === this.activeSectionId())) {
          this.activeSectionId.set(course.sections[0]?.id ?? null);
        }
        this.courseForm.reset({
          title: course.title,
          subject: course.subject,
          year: course.year,
          instructor: course.instructor,
          image: course.image,
          description: course.description,
          status: course.status ?? 'Published',
          price: course.price ?? 0,
        });
      } else if (!id) {
        this.showCourseSettings.set(true);
        const queryYear = this.route.snapshot.queryParamMap.get('year');
        this.courseForm.reset({
          title: '',
          subject: '',
          year: queryYear && this.years().includes(queryYear) ? queryYear : '3rd Secondary',
          instructor: '',
          image: '',
          description: '',
          status: 'Published',
          price: 0,
        });
      }
    });

    effect(() => {
      const id = this.courseId();
      if (id) this.courseStore.loadCourse(id);
    });

    effect(() => {
      const grade = this.legacyGrade();
      if (grade) {
        void this.router.navigate(['/instructor-portal', 'courses', 'grade', grade.id], { replaceUrl: true });
      }
    });

    const notice = this.route.snapshot.queryParamMap.get('notice');
    if (notice) this.statusMessage.set(notice);
  }

  saveCourseDetails(): void {
    const required = [this.courseForm.controls.title, this.courseForm.controls.subject, this.courseForm.controls.description];
    for (const control of required) if (!control.value.trim()) control.setErrors({ required: true });
    const raw = this.courseForm.getRawValue();
    const numericPrice = Number(raw.price);
    if (!Number.isInteger(numericPrice) || numericPrice < 0) {
      this.courseForm.controls.price.setErrors({ min: true });
    }
    if (this.courseForm.invalid) {
      this.courseForm.markAllAsTouched();
      return;
    }

    const input: CreateCourseInput = { ...raw, price: numericPrice };
    const id = this.courseId();
    if (id) {
      this.courseStore.updateCourse(id, input).subscribe({
        next: () => this.notify('Course details saved.'),
        error: () => this.notify(this.courseStore.error() ?? 'Could not save course details.'),
      });
      return;
    }

    this.courseStore.createCourse(input).subscribe({
      next: (created) => void this.router.navigate(['/instructor-portal', 'courses', created.id]),
      error: () => this.notify(this.courseStore.error() ?? 'Could not create this course.'),
    });
  }

  selectSection(sectionId: string): void {
    this.activeSectionId.set(sectionId);
    this.lessonPickerSectionId.set(null);
    this.cancelSectionEdit();
  }

  toggleCourseSettings(): void {
    this.showCourseSettings.update((value) => !value);
  }

  moveLesson(sectionId: string, lessonId: string, direction: -1 | 1): void {
    const course = this.course();
    const section = course?.sections.find((entry) => entry.id === sectionId);
    const items = section?.lectures[0]?.items ?? [];
    const index = items.findIndex((item) => item.id === lessonId);
    const target = index + direction;
    if (!course || index < 0 || target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    this.courseStore.reorderLessons(course.id, reordered.map((item) => item.id)).subscribe({
      next: () => this.notify('Lesson order updated.'),
      error: () => this.notify(this.courseStore.error() ?? 'Could not reorder lessons.'),
    });
  }

  saveSection(): void {
    const course = this.course();
    const title = this.sectionTitleControl.value.trim();
    if (!course || !title) {
      this.sectionTitleControl.setErrors({ required: true });
      this.sectionTitleControl.markAsTouched();
      return;
    }
    const editingId = this.editingSectionId();
    const duplicate = course.sections.some((entry) => entry.id !== editingId && entry.title.toLowerCase() === title.toLowerCase());
    if (duplicate) {
      this.notify('A section with this name already exists in the course.');
      return;
    }
    if (editingId) {
      this.courseStore.updateSection(course.id, editingId, title).subscribe({
        next: () => { this.notify(`Updated section "${title}".`); this.cancelSectionEdit(); },
        error: () => this.notify(this.courseStore.error() ?? 'Could not rename this section.'),
      });
      return;
    }

    this.courseStore.createSection(course.id, title, course.sections.length + 1).subscribe({
      next: (created) => {
        this.activeSectionId.set(created.id);
        this.notify(`Added section "${created.name}".`);
        this.cancelSectionEdit();
      },
      error: () => this.notify(this.courseStore.error() ?? 'Could not create this section.'),
    });
  }

  editSection(sectionId: string, title: string): void {
    this.editingSectionId.set(sectionId);
    this.sectionTitleControl.setValue(title);
  }

  cancelSectionEdit(): void {
    this.editingSectionId.set(null);
    this.sectionTitleControl.reset('');
  }

  deleteSection(sectionId: string, title: string): void {
    const course = this.course();
    const section = course?.sections.find((entry) => entry.id === sectionId);
    if (!course || !section) return;
    const lessonIds = section.lectures.flatMap((container) => container.items.map((item) => item.id));
    const deleteSection = () => this.courseStore.deleteSection(course.id, sectionId).subscribe({
      next: () => {
        this.notify(`Deleted section "${title}".`);
        if (this.editingSectionId() === sectionId) this.cancelSectionEdit();
      },
      error: () => this.notify(this.courseStore.error() ?? 'Could not delete this section.'),
    });
    if (!lessonIds.length) { deleteSection(); return; }
    this.courseStore.deleteLessons(course.id, lessonIds).subscribe({
      next: () => deleteSection(),
      error: () => this.notify(this.courseStore.error() ?? 'Could not delete the lessons in this section.'),
    });
  }

  openLessonPicker(sectionId: string): void {
    this.lessonPickerSectionId.update((current) => current === sectionId ? null : sectionId);
  }

  startLesson(sectionId: string, type: LessonEditorType): void {
    const course = this.course();
    const section = course?.sections.find((entry) => entry.id === sectionId);
    if (!course || !section) return;
    this.lessonPickerSectionId.set(null);
    const apiType = type === 'video' ? 'tutorial' : type === 'article' ? 'attachment' : type;
    void this.router.navigate(['/instructor-portal', 'courses', course.id, 'sections', section.id, 'lessons', 'new', apiType]);
  }

  previewLesson(item: LessonItem): void {
    const course = this.course();
    if (!course) return;
    this.previewItem.set(item);
    this.previewUrl.set(null);
    this.previewContentType.set(null);
    this.previewQuiz.set(null);
    this.previewError.set(null);

    if (item.type === 'quiz') {
      this.previewLoading.set(true);
      this.courseApi.getQuizPreview(course.id, item.id).subscribe({
        next: (quiz) => { this.previewQuiz.set(quiz); this.previewLoading.set(false); },
        error: () => { this.previewError.set('Could not load this quiz preview.'); this.previewLoading.set(false); },
      });
      return;
    }

    if (item.videoId) {
      this.previewUrl.set(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}`);
      return;
    }

    this.previewLoading.set(true);
    this.courseApi.getLessonPreviewUrl(course.id, item.id).subscribe({
      next: (response) => {
        this.previewUrl.set(response.url);
        this.previewContentType.set(response.contentType);
        this.previewLoading.set(false);
      },
      error: () => { this.previewError.set('The material could not be loaded. Check that its upload was confirmed.'); this.previewLoading.set(false); },
    });
  }

  closePreview(): void {
    this.previewItem.set(null);
    this.previewUrl.set(null);
    this.previewQuiz.set(null);
    this.previewError.set(null);
  }

  previewIsVideo(): boolean {
    const item = this.previewItem();
    return item?.type === 'video' || !!this.previewContentType()?.startsWith('video/');
  }

  previewIsPdf(): boolean {
    return this.previewContentType()?.includes('pdf') === true || this.previewItem()?.type === 'pdf';
  }

  openEditItem(sectionId: string, item: LessonItem): void {
    const course = this.course();
    const section = course?.sections.find((entry) => entry.id === sectionId);
    if (!course || !section) return;
    void this.router.navigate(['/instructor-portal', 'courses', course.id, 'sections', section.id, 'lessons', item.id, 'edit']);
  }

  removeItem(_sectionId: string, itemId: string): void {
    const course = this.course();
    if (!course || !window.confirm('Remove this lesson?')) return;
    this.courseStore.deleteLesson(course.id, itemId).subscribe({
      next: () => this.notify('Lesson removed.'),
      error: () => this.notify(this.courseStore.error() ?? 'Could not remove this lesson.'),
    });
  }

  typeLabel(type: LessonItem['type']): string {
    switch (type) {
      case 'quiz': return 'Quiz';
      case 'video': return 'Tutorial';
      case 'article': return 'Attachment';
      case 'pdf': return 'Attachment';
      case 'homework': return 'Homework';
    }
  }

  private notify(message: string): void {
    this.statusMessage.set(message);
  }
}
