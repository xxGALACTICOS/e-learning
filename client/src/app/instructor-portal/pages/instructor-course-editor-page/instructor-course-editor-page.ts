import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowRightMicro,
  heroClipboardDocumentCheckMicro,
  heroDocumentTextMicro,
  heroInboxArrowDownMicro,
  heroVideoCameraMicro,
} from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { Course, CourseStatus } from '../../../courses/models/course.model';
import { CourseService, CreateCourseInput } from '../../../courses/services/course.service';
import { ACADEMIC_YEARS, COURSE_COVER_PRESETS } from '../../../data/mock-data';
import { Lecture, LectureSection } from '../../../lectures/models/lecture.model';
import { LessonEditorType, LessonItem } from '../../../lessons/models/lesson.model';
import { PortalBreadcrumbs } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import type { PortalBreadcrumb } from '../../components/portal-breadcrumbs/portal-breadcrumbs';
import { InstructorPortalService } from '../../services/instructor-portal.service';

type LessonItemEntry = {
  item: LessonItem;
  index: number;
  first: boolean;
  last: boolean;
};

type LectureBlock = {
  id: string | null;
  title: string;
  section?: LectureSection;
  items: LessonItemEntry[];
};

@Component({
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NgIcon, PortalBreadcrumbs],
  viewProviders: [
    provideIcons({
      heroArrowRightMicro,
      heroClipboardDocumentCheckMicro,
      heroDocumentTextMicro,
      heroInboxArrowDownMicro,
      heroVideoCameraMicro,
    }),
  ],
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
  readonly breadcrumbs = computed<PortalBreadcrumb[]>(() => {
    const items: PortalBreadcrumb[] = [{ label: 'Courses', link: '/instructor-portal/courses' }];
    if (this.isNew()) {
      items.push({ label: 'New course' });
    } else {
      items.push({ label: this.course()?.title ?? 'Course' });
    }
    return items;
  });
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
  readonly lessonPickerLectureId = signal<string | null>(null);
  readonly lessonPickerSectionId = signal<string | null>(null);

  readonly lectureSectionTitleControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly lectureSectionFormLectureId = signal<string | null>(null);
  readonly editingLectureSectionId = signal<string | null>(null);

  readonly lessonTypes: {
    type: LessonEditorType;
    label: string;
    description: string;
    icon: string;
    iconClass: string;
  }[] = [
    {
      type: 'quiz',
      label: 'Quiz',
      description: 'Build questions and set the score.',
      icon: 'heroClipboardDocumentCheckMicro',
      iconClass: 'bg-[#eef4ff] text-[#4378ea]',
    },
    {
      type: 'video',
      label: 'Video',
      description: 'Attach a video lecture.',
      icon: 'heroVideoCameraMicro',
      iconClass: 'bg-[#f3efff] text-[#7c5cd6]',
    },
    {
      type: 'article',
      label: 'Article',
      description: 'Write a reading lesson.',
      icon: 'heroDocumentTextMicro',
      iconClass: 'bg-[#ecfbf3] text-[#1f9d63]',
    },
    {
      type: 'homework',
      label: 'Homework',
      description: 'Students upload a PDF to be graded.',
      icon: 'heroInboxArrowDownMicro',
      iconClass: 'bg-[#fff4e6] text-[#d9822b]',
    },
  ];

  readonly lectureForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    price: new FormControl('', { nonNullable: true }),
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

    const notice = this.route.snapshot.queryParamMap.get('notice');
    if (notice) this.statusMessage.set(notice);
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
    if (this.lessonPickerLectureId() === lectureId) this.cancelLessonPicker();
    if (this.lectureSectionFormLectureId() === lectureId) this.cancelLectureSectionEdit();
    this.notify(`Deleted lecture "${title}".`);
  }

  openLessonPicker(lectureId: string, sectionId: string | null = null): void {
    const sameTarget =
      this.lessonPickerLectureId() === lectureId && this.lessonPickerSectionId() === sectionId;
    if (sameTarget) {
      this.cancelLessonPicker();
      return;
    }
    this.lessonPickerLectureId.set(lectureId);
    this.lessonPickerSectionId.set(sectionId);
  }

  cancelLessonPicker(): void {
    this.lessonPickerLectureId.set(null);
    this.lessonPickerSectionId.set(null);
  }

  startLesson(lectureId: string, type: LessonEditorType): void {
    const course = this.course();
    if (!course) return;
    const sectionId = this.lessonPickerSectionId();
    this.cancelLessonPicker();
    void this.router.navigate(
      ['/instructor-portal', 'courses', course.id, 'lectures', lectureId, 'lessons', 'new', type],
      sectionId ? { queryParams: { section: sectionId } } : {},
    );
  }

  openEditItem(lectureId: string, item: LessonItem): void {
    const course = this.course();
    if (!course) return;
    void this.router.navigate([
      '/instructor-portal',
      'courses',
      course.id,
      'lectures',
      lectureId,
      'lessons',
      item.id,
      'edit',
    ]);
  }

  toggleItemStatus(lectureId: string, itemId: string): void {
    const course = this.course();
    if (course) this.courseService.toggleLessonItemStatus(course.id, lectureId, itemId);
  }

  moveItem(lectureId: string, itemId: string, direction: 'up' | 'down'): void {
    const course = this.course();
    if (!course) return;
    const lecture = this.findLecture(lectureId);
    if (!lecture) return;
    const block = this.lectureItemBlocks(lecture).find((entry) =>
      entry.items.some((row) => row.item.id === itemId),
    );
    if (!block) return;
    const position = block.items.findIndex((row) => row.item.id === itemId);
    const neighbour = block.items[direction === 'up' ? position - 1 : position + 1];
    if (!neighbour) return;
    this.courseService.swapLessonItems(course.id, lectureId, itemId, neighbour.item.id);
  }

  moveItemToSection(lectureId: string, itemId: string, sectionId: string): void {
    const course = this.course();
    if (!course) return;
    this.courseService.moveLessonItemToSection(course.id, lectureId, itemId, sectionId || null);
    const title = this.findLecture(lectureId)?.sections?.find((entry) => entry.id === sectionId);
    this.notify(title ? `Moved to "${title.title}".` : 'Moved out of its section.');
  }

  removeItem(lectureId: string, itemId: string): void {
    const course = this.course();
    if (!course || !window.confirm('Remove this lesson?')) return;
    this.courseService.removeLessonItem(course.id, lectureId, itemId);
  }

  typeLabel(type: LessonItem['type']): string {
    switch (type) {
      case 'quiz':
        return 'Quiz';
      case 'video':
        return 'Video';
      case 'article':
        return 'Article';
      case 'pdf':
        return 'PDF';
      case 'homework':
        return 'Homework';
    }
  }

  lectureItemBlocks(lecture: Lecture): LectureBlock[] {
    const sections = lecture.sections ?? [];
    const sectionIds = new Set(sections.map((section) => section.id));
    const entries = (items: LessonItem[]): LessonItemEntry[] =>
      items.map((item, position) => ({
        item,
        index: lecture.items.findIndex((entry) => entry.id === item.id),
        first: position === 0,
        last: position === items.length - 1,
      }));

    const blocks: LectureBlock[] = [];
    const ungrouped = lecture.items.filter(
      (item) => !item.sectionId || !sectionIds.has(item.sectionId),
    );
    if (ungrouped.length) {
      blocks.push({ id: null, title: 'Not in a section', items: entries(ungrouped) });
    }

    for (const section of sections) {
      blocks.push({
        id: section.id,
        title: section.title,
        section,
        items: entries(lecture.items.filter((item) => item.sectionId === section.id)),
      });
    }

    return blocks;
  }

  hasLectureSections(lecture: Lecture): boolean {
    return !!lecture.sections?.length;
  }

  openAddLectureSection(lectureId: string): void {
    this.lectureSectionFormLectureId.set(lectureId);
    this.editingLectureSectionId.set(null);
    this.lectureSectionTitleControl.reset('');
  }

  openEditLectureSection(lectureId: string, section: LectureSection): void {
    this.lectureSectionFormLectureId.set(lectureId);
    this.editingLectureSectionId.set(section.id);
    this.lectureSectionTitleControl.setValue(section.title);
  }

  cancelLectureSectionEdit(): void {
    this.lectureSectionFormLectureId.set(null);
    this.editingLectureSectionId.set(null);
    this.lectureSectionTitleControl.reset('');
  }

  saveLectureSection(lectureId: string): void {
    const course = this.course();
    const title = this.lectureSectionTitleControl.value.trim();
    if (!course || !title) {
      this.lectureSectionTitleControl.setErrors({ required: true });
      this.lectureSectionTitleControl.markAsTouched();
      return;
    }

    const editingId = this.editingLectureSectionId();
    if (editingId) {
      if (!this.courseService.updateLectureSection(course.id, lectureId, editingId, title)) return;
      this.notify(`Renamed section to "${title}".`);
    } else {
      const section = this.courseService.addLectureSection(course.id, lectureId, title);
      if (!section) return;
      this.notify(`Added section "${section.title}".`);
    }
    this.cancelLectureSectionEdit();
  }

  deleteLectureSection(lectureId: string, section: LectureSection): void {
    const course = this.course();
    if (!course) return;
    if (
      !window.confirm(`Delete the section "${section.title}"? Its lessons stay in the lecture.`)
    ) {
      return;
    }
    if (this.courseService.deleteLectureSection(course.id, lectureId, section.id)) {
      this.notify(`Deleted section "${section.title}".`);
      if (this.editingLectureSectionId() === section.id) this.cancelLectureSectionEdit();
    }
  }

  private findLecture(lectureId: string): Lecture | undefined {
    return this.course()
      ?.sections.flatMap((section) => section.lectures)
      .find((entry) => entry.id === lectureId);
  }

  private notify(message: string): void {
    this.statusMessage.set(message);
  }
}
