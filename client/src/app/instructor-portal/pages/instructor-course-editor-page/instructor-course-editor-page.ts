import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Course, CourseStatus } from '../../../courses/models/course.model';
import { CourseService, CreateCourseInput } from '../../../courses/services/course.service';
import { ACADEMIC_YEARS, COURSE_COVER_PRESETS } from '../../../data/mock-data';
import { Lecture } from '../../../lectures/models/lecture.model';
import {
  ContentPublishStatus,
  LessonContentType,
  LessonItem,
} from '../../../lessons/models/lesson.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './instructor-course-editor-page.html',
})
export class InstructorCourseEditorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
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
  readonly legacyGrade = computed(() => {
    const id = this.courseId();
    return id && !this.course() ? (this.portalService.getGradeById(id) ?? null) : null;
  });
  readonly years = computed(() => [
    ...new Set([...ACADEMIC_YEARS, ...this.portalService.grades().map((grade) => grade.label)]),
  ]);
  readonly subjects = computed(() =>
    [
      ...new Set(
        this.courseService
          .courses()
          .map((course) => course.subject.trim())
          .filter(Boolean),
      ),
    ].sort(),
  );
  readonly statusMessage = signal<string | null>(null);

  readonly courseForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    year: new FormControl('3rd Secondary', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    instructor: new FormControl('', { nonNullable: true }),
    image: new FormControl(COURSE_COVER_PRESETS[0].url, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    status: new FormControl<CourseStatus>('Published', { nonNullable: true }),
  });

  readonly sectionTitleControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly editingSectionId = signal<string | null>(null);
  readonly activeLectureSectionId = signal<string | null>(null);
  readonly editingLectureId = signal<string | null>(null);
  readonly activeItemLectureId = signal<string | null>(null);
  readonly editingItemId = signal<string | null>(null);

  readonly lectureForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    price: new FormControl('', { nonNullable: true }),
  });

  readonly itemForm = new FormGroup({
    type: new FormControl<LessonContentType>('video', { nonNullable: true }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    duration: new FormControl(15, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    videoId: new FormControl('', { nonNullable: true }),
    fileUrl: new FormControl('', { nonNullable: true }),
    fileName: new FormControl('', { nonNullable: true }),
    articleContent: new FormControl('', { nonNullable: true }),
    questionCount: new FormControl(10, { nonNullable: true, validators: [Validators.min(1)] }),
    passScore: new FormControl(70, {
      nonNullable: true,
      validators: [Validators.min(0), Validators.max(100)],
    }),
    status: new FormControl<ContentPublishStatus>('Published', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const id = this.courseId();
      if (this.initializedCourseId === id) return;
      this.initializedCourseId = id;

      const course = this.course();
      if (course) {
        this.courseForm.reset({
          title: course.title,
          subject: course.subject,
          year: course.year,
          instructor: course.instructor,
          image: course.image,
          description: course.description,
          status: course.status ?? 'Published',
        });
      } else if (!id) {
        const queryYear = this.route.snapshot.queryParamMap.get('year');
        this.courseForm.reset({
          title: '',
          subject: '',
          year: queryYear && this.years().includes(queryYear) ? queryYear : '3rd Secondary',
          instructor: this.portalService.instructor().name,
          image: COURSE_COVER_PRESETS[0].url,
          description: '',
          status: 'Published',
        });
      }
    });

    effect(() => {
      const grade = this.legacyGrade();
      if (grade) {
        void this.router.navigate(['/instructor-portal', 'courses', 'grade', grade.id], {
          replaceUrl: true,
        });
      }
    });
  }

  saveCourseDetails(): void {
    const requiredControls = [
      this.courseForm.controls.title,
      this.courseForm.controls.subject,
      this.courseForm.controls.description,
    ];
    for (const control of requiredControls) {
      if (!control.value.trim()) control.setErrors({ required: true });
    }

    if (this.courseForm.invalid) {
      this.courseForm.markAllAsTouched();
      return;
    }

    const input: CreateCourseInput = this.courseForm.getRawValue();
    const id = this.courseId();
    if (id) {
      if (!this.course()) return;
      this.courseService.updateCourse(id, input);
      this.portalService.syncCourseTitle(id, input.title);
      this.notify('Course details saved.');
      return;
    }

    const created = this.courseService.createCourse(input);
    void this.router.navigate(['/instructor-portal', 'courses', created.id]);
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
    if (editingId) {
      if (!this.courseService.updateSection(course.id, editingId, title)) return;
      this.notify(`Updated section "${title}".`);
    } else {
      const section = this.courseService.addSection(course.id, title);
      if (!section) return;
      this.notify(`Added section "${section.title}".`);
    }
    this.cancelSectionEdit();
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
    if (!course || !window.confirm(`Delete "${title}" and all of its lectures?`)) return;
    if (this.courseService.deleteSection(course.id, sectionId)) {
      this.notify(`Deleted section "${title}".`);
      if (this.editingSectionId() === sectionId) this.cancelSectionEdit();
    }
  }

  openAddLecture(sectionId: string): void {
    this.editingLectureId.set(null);
    this.activeLectureSectionId.set(sectionId);
    this.lectureForm.reset({ title: '', description: '', price: '' });
  }

  openEditLecture(sectionId: string, lecture: Lecture): void {
    this.editingLectureId.set(lecture.id);
    this.activeLectureSectionId.set(sectionId);
    this.lectureForm.reset({
      title: lecture.title,
      description: lecture.description,
      price: lecture.price?.toString() ?? '',
    });
  }

  cancelLectureEdit(): void {
    this.activeLectureSectionId.set(null);
    this.editingLectureId.set(null);
    this.lectureForm.reset({ title: '', description: '', price: '' });
  }

  saveLecture(sectionId: string): void {
    const course = this.course();
    const title = this.lectureForm.controls.title.value.trim();
    if (!course || !title) {
      this.lectureForm.controls.title.setErrors({ required: true });
      this.lectureForm.markAllAsTouched();
      return;
    }

    const { description, price } = this.lectureForm.getRawValue();
    const parsedPrice = price.trim() === '' ? null : Number(price);
    const input = {
      title,
      description,
      price: Number.isFinite(parsedPrice) && (parsedPrice ?? 0) > 0 ? parsedPrice : null,
    };
    const editingId = this.editingLectureId();
    if (editingId) {
      if (!this.courseService.updateLecture(course.id, sectionId, editingId, input)) return;
      this.notify(`Updated lecture "${title}".`);
    } else {
      const lecture = this.courseService.addLecture(course.id, sectionId, input);
      if (!lecture) return;
      this.notify(`Added lecture "${lecture.title}".`);
    }
    this.cancelLectureEdit();
  }

  deleteLecture(sectionId: string, lectureId: string, title: string): void {
    const course = this.course();
    if (!course || !window.confirm(`Delete "${title}" and all of its learning materials?`)) return;
    this.courseService.deleteLecture(course.id, sectionId, lectureId);
    if (this.editingLectureId() === lectureId) this.cancelLectureEdit();
    if (this.activeItemLectureId() === lectureId) this.cancelItemEdit();
    this.notify(`Deleted lecture "${title}".`);
  }

  openAddItem(lectureId: string, type: LessonContentType = 'video'): void {
    this.editingItemId.set(null);
    this.activeItemLectureId.set(lectureId);
    this.itemForm.reset({
      type,
      title: '',
      duration: type === 'quiz' ? 20 : 15,
      videoId: '',
      fileUrl: '',
      fileName: '',
      articleContent: '',
      questionCount: 10,
      passScore: 70,
      status: 'Published',
    });
    this.updateItemTypeValidators();
  }

  openEditItem(lectureId: string, item: LessonItem): void {
    this.editingItemId.set(item.id);
    this.activeItemLectureId.set(lectureId);
    this.itemForm.reset({
      type: item.type,
      title: item.title,
      duration: item.duration,
      videoId: item.videoId ?? '',
      fileUrl: item.fileUrl ?? '',
      fileName: item.fileName ?? '',
      articleContent: item.articleContent ?? '',
      questionCount: item.questionCount ?? 10,
      passScore: item.passScore ?? 70,
      status: item.status ?? 'Published',
    });
    this.updateItemTypeValidators();
  }

  onItemTypeChange(): void {
    this.updateItemTypeValidators();
  }

  saveItem(lectureId: string): void {
    const course = this.course();
    const type = this.itemForm.controls.type.value;
    const title = this.itemForm.controls.title.value.trim();
    if (
      !course ||
      this.itemForm.invalid ||
      !title ||
      (type === 'article' && !this.itemForm.controls.articleContent.value.trim())
    ) {
      if (!title) this.itemForm.controls.title.setErrors({ required: true });
      this.itemForm.markAllAsTouched();
      return;
    }

    const value = this.itemForm.getRawValue();
    const input = {
      ...value,
      videoId: type === 'video' ? value.videoId : undefined,
      fileUrl: type === 'pdf' ? value.fileUrl : undefined,
      fileName: type === 'pdf' ? value.fileName : undefined,
      articleContent: type === 'article' ? value.articleContent : undefined,
      questionCount: type === 'quiz' ? value.questionCount : undefined,
      passScore: type === 'quiz' ? value.passScore : undefined,
    };
    const editingId = this.editingItemId();
    if (editingId) {
      this.courseService.updateLessonItem(course.id, lectureId, editingId, input);
      this.notify(`Updated "${title}".`);
    } else {
      const item = this.courseService.addLessonItem(course.id, lectureId, input);
      if (!item) return;
      this.notify(`Added "${item.title}".`);
    }
    this.cancelItemEdit();
  }

  cancelItemEdit(): void {
    this.activeItemLectureId.set(null);
    this.editingItemId.set(null);
  }

  toggleItemStatus(lectureId: string, itemId: string): void {
    const course = this.course();
    if (course) this.courseService.toggleLessonItemStatus(course.id, lectureId, itemId);
  }

  moveItem(lectureId: string, itemId: string, direction: 'up' | 'down'): void {
    const course = this.course();
    if (course) this.courseService.moveLessonItem(course.id, lectureId, itemId, direction);
  }

  removeItem(lectureId: string, itemId: string): void {
    const course = this.course();
    if (!course || !window.confirm('Remove this learning item?')) return;
    this.courseService.removeLessonItem(course.id, lectureId, itemId);
  }

  private updateItemTypeValidators(): void {
    const type = this.itemForm.controls.type.value;
    const fileUrl = this.itemForm.controls.fileUrl;
    const articleContent = this.itemForm.controls.articleContent;

    fileUrl.setValidators(
      type === 'pdf' ? [Validators.required, Validators.pattern(/^https?:\/\/\S+$/i)] : [],
    );
    articleContent.setValidators(type === 'article' ? [Validators.required] : []);
    fileUrl.updateValueAndValidity({ emitEvent: false });
    articleContent.updateValueAndValidity({ emitEvent: false });
  }

  private notify(message: string): void {
    this.statusMessage.set(message);
  }
}
