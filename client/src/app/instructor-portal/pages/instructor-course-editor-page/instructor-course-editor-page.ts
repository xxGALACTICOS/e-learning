import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowLeftMicro,
  heroArrowRightMicro,
  heroArrowUpTrayMicro,
  heroChevronDownMicro,
  heroClipboardDocumentCheckMicro,
  heroDocumentTextMicro,
  heroFolderArrowDownMicro,
  heroInboxArrowDownMicro,
  heroPencilSquareMicro,
  heroPlusMicro,
  heroVideoCameraMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { map } from 'rxjs';
import { heroFolder, heroFolderOpen } from '@ng-icons/heroicons/outline';
import { Section } from '../../../courses/models/course-section.model';
import { Course, CourseStatus } from '../../../courses/models/course.model';
import { CourseApiService } from '../../../courses/services/course-api.service';
import { SUBJECT_OPTIONS } from '../../../courses/services/course-api.adapter';
import { CourseService, CreateCourseInput } from '../../../courses/services/course.service';
import { ACADEMIC_YEARS } from '../../../shared/constants/catalog.constants';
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
      heroArrowLeftMicro,
      heroArrowRightMicro,
      heroArrowUpTrayMicro,
      heroChevronDownMicro,
      heroClipboardDocumentCheckMicro,
      heroDocumentTextMicro,
      heroFolderArrowDownMicro,
      heroInboxArrowDownMicro,
      heroPencilSquareMicro,
      heroPlusMicro,
      heroVideoCameraMicro,
      heroXMarkMicro,
      heroFolder,
      heroFolderOpen,
    }),
  ],
  templateUrl: './instructor-course-editor-page.html',
})
export class InstructorCourseEditorPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly portalService = inject(InstructorPortalService);
  private readonly api = inject(CourseApiService);
  private initializedCourseId: string | null | undefined;

  readonly loadingCourse = signal(false);

  readonly isRemote = computed(() => this.course()?.source === 'api');
  readonly isAdminStudio = computed(() => this.router.url.startsWith('/admin/'));
  readonly coursesListUrl = computed(() => this.isAdminStudio() ? '/admin/courses' : '/instructor-portal/courses');

  readonly courseId = toSignal(this.route.paramMap.pipe(map((params) => params.get('courseId'))), {
    initialValue: this.route.snapshot.paramMap.get('courseId'),
  });
  readonly course = computed(() => {
    const id = this.courseId();
    return id ? (this.courseService.getCourseById(id) ?? null) : null;
  });
  readonly isNew = computed(() => this.courseId() === null);
  readonly breadcrumbs = computed<PortalBreadcrumb[]>(() => {
    const items: PortalBreadcrumb[] = [{ label: 'Courses', link: this.coursesListUrl() }];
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
      ...new Set([
        ...SUBJECT_OPTIONS,
        ...this.courseService
          .courses()
          .map((course) => course.subject.trim())
          .filter(Boolean),
      ]),
    ].sort(),
  );
  readonly statusMessage = signal<string | null>(null);
  readonly imageUploadError = signal<string | null>(null);

  readonly courseForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    year: new FormControl('3rd Secondary', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    instructor: new FormControl('', { nonNullable: true }),
    image: new FormControl('', {
      nonNullable: true,
    }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    price: new FormControl('150', {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    status: new FormControl<CourseStatus>('Published', { nonNullable: true }),
  });

  readonly sectionTitleControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly editingSectionId = signal<string | null>(null);
  readonly showSectionForm = signal(false);
  readonly editDetailsExpanded = signal(false);
  readonly activeSectionId = signal<string | null>(null);
  readonly activeSection = computed(() => {
    const id = this.activeSectionId();
    return id ? (this.course()?.sections.find((section) => section.id === id) ?? null) : null;
  });
  readonly activeLectureSectionId = signal<string | null>(null);
  readonly editingLectureId = signal<string | null>(null);
  readonly lessonPickerLectureId = signal<string | null>(null);
  readonly lessonPickerSectionId = signal<string | null>(null);
  readonly importTargetLectureId = signal<string | null>(null);
  readonly showImportLessons = signal(false);
  readonly importTargetLecture = computed(() => {
    const id = this.importTargetLectureId();
    return id ? (this.findLecture(id) ?? null) : null;
  });
  readonly importTargetFolderTitle = computed(() => {
    const lectureId = this.importTargetLectureId();
    if (!lectureId) return '';
    for (const section of this.course()?.sections ?? []) {
      if (section.lectures.some((lecture) => lecture.id === lectureId)) return section.title;
    }
    return '';
  });
  readonly showReusableSections = signal(false);
  readonly reusingContent = signal(false);
  readonly reusableCourses = computed(() =>
    this.courseService.courses().filter((entry) => entry.id !== this.courseId()),
  );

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
      const course = this.course();
      if (id && !course) return;
      if (this.initializedCourseId === id) return;
      this.initializedCourseId = id;

      if (course) {
        this.courseForm.reset({
          title: course.title,
          subject: course.subject,
          year: course.year,
          instructor: course.instructor,
          image: course.image,
          description: course.description,
          price: String(course.price ?? 150),
          status: course.status ?? 'Published',
        });
      } else if (!id) {
        const queryYear = this.route.snapshot.queryParamMap.get('year');
        this.courseForm.reset({
          title: '',
          subject: '',
          year: queryYear && this.years().includes(queryYear) ? queryYear : '3rd Secondary',
          instructor: this.portalService.instructor().name,
          image: '',
          description: '',
          price: '150',
          status: 'Published',
        });
      }
    });

    effect(() => {
      const grade = this.legacyGrade();
      if (grade) {
        void this.router.navigate(this.isAdminStudio() ? ['/admin', 'courses'] : ['/instructor-portal', 'courses', 'grade', grade.id], {
          replaceUrl: true,
        });
      }
    });

    const notice = this.route.snapshot.queryParamMap.get('notice');
    if (notice) this.statusMessage.set(notice);
  }

  ngOnInit(): void {
    const requestedAction = this.route.snapshot.queryParamMap.get('action');
    if (requestedAction === 'import-sections') this.showReusableSections.set(true);
    this.openRequestedSection();
    if (this.isAdminStudio()) {
      void this.portalService.loadAllCourses();
    }
    const id = this.courseId();
    if (!id || this.course()) return;
    this.loadingCourse.set(true);
    void this.portalService.loadCourse(id).then((course) => {
      this.loadingCourse.set(false);
      if (!course) this.statusMessage.set('This course could not be loaded from the server.');
      else this.openRequestedSection();
    });
  }

  private openRequestedSection(): void {
    const requested =
      this.route.snapshot.queryParamMap.get('folder') ??
      this.route.snapshot.queryParamMap.get('section');
    if (!requested) return;
    const exists = this.course()?.sections.some((section) => section.id === requested);
    if (exists) this.activeSectionId.set(requested);
  }

  async saveCourseDetails(): Promise<void> {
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

    const { price, ...rest } = this.courseForm.getRawValue();
    const parsedPrice = Number(price);
    const input: CreateCourseInput = {
      ...rest,
      price: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.round(parsedPrice) : 150,
    };
    const id = this.courseId();
    if (id && !this.isRemote()) {
      if (!this.course()) return;
      this.courseService.updateCourse(id, input);
      this.portalService.syncCourseTitle(id, input.title);
      this.notify('Course details saved.');
      return;
    }
    try {
      const saved = await this.portalService.saveCourse(id, input);
      if (id) {
        this.portalService.syncCourseTitle(id, input.title);
        this.notify('Course details saved.');
        return;
      }
      await this.router.navigate(this.isAdminStudio() ? ['/admin', 'courses', saved.id, 'studio'] : ['/instructor-portal', 'courses', saved.id]);
    } catch (error) {
      const body = (error as { error?: { detail?: unknown; message?: unknown } })?.error;
      const message =
        (typeof body?.detail === 'string' && body.detail) ||
        (typeof body?.message === 'string' && body.message) ||
        'Could not save the course. Please check the details and try again.';
      this.notify(message);
    }
  }

  private async refreshCurrentCourse(): Promise<void> {
    const course = this.course();
    if (!course) return;
    const refreshed = await this.portalService.loadCourse(course.id);
    if (!refreshed) this.notify('Could not refresh the course from the server.');
  }

  async saveSection(): Promise<void> {
    const course = this.course();
    const title = this.sectionTitleControl.value.trim();
    if (!course || !title) {
      this.sectionTitleControl.setErrors({ required: true });
      this.sectionTitleControl.markAsTouched();
      return;
    }

    const editingId = this.editingSectionId();
    if (this.isRemote()) {
      if (editingId) {
        const section = course.sections.find((entry) => entry.id === editingId);
        const items = section?.lectures.flatMap((lecture) => lecture.items) ?? [];
        if (!items.length) {
          this.courseService.updateSection(course.id, editingId, title);
        } else {
          try {
            await Promise.all(
              items.map((item) =>
                this.api.updateLesson(course.id, item.id, { sectionName: title }),
              ),
            );
            await this.refreshCurrentCourse();
          } catch {
            this.notify('Could not rename the section.');
            return;
          }
        }
        if (editingId && this.activeSectionId() === editingId) {
          this.activeSectionId.set(`sec:${title}`);
        }
        this.notify(`Updated folder "${title}".`);
      } else {
        // Empty folders live in the store until their first lesson is persisted.
        const section = this.courseService.addSection(course.id, title);
        if (!section) return;
        this.notify(`Added folder "${section.title}".`);
      }
      this.cancelSectionEdit();
      return;
    }

    if (editingId) {
      if (!this.courseService.updateSection(course.id, editingId, title)) return;
      this.notify(`Updated folder "${title}".`);
    } else {
      const section = this.courseService.addSection(course.id, title);
      if (!section) return;
      this.notify(`Added folder "${section.title}".`);
    }
    this.cancelSectionEdit();
  }

  async reuseSection(sourceCourseId: string, sourceSectionId: string): Promise<void> {
    const target = this.course();
    const source = this.courseService.getCourseById(sourceCourseId);
    const section = source?.sections.find((entry) => entry.id === sourceSectionId);
    if (!target || !source || !section || this.reusingContent()) return;
    if (target.sections.some((entry) => entry.title.toLowerCase() === section.title.toLowerCase())) {
      this.notify(`A folder named "${section.title}" already exists in this course.`);
      return;
    }
    this.reusingContent.set(true);
    try {
      if (!target.source || target.source !== 'api') {
        this.copySectionLocally(target.id, section);
        this.notify(`Imported "${section.title}" from ${source.title}.`);
        this.showReusableSections.set(false);
        return;
      }

      if (!section.lectures.some((lecture) => lecture.items.length)) {
        this.courseService.addSection(target.id, section.title);
      } else {
        let position =
          target.sections.reduce(
            (sum, entry) => sum + entry.lectures.reduce((n, lecture) => n + lecture.items.length, 0),
            0,
          ) + 1;
        const items = section.lectures.flatMap((lecture) => lecture.items);
        for (const item of items) {
          await this.api.reuseLesson(target.id, {
            sourceCourseId,
            sourceLessonId: item.id,
            sectionName: section.title,
            position: position++,
          });
        }
        await this.refreshCurrentCourse();
      }
      this.notify(`Imported "${section.title}" from ${source.title}.`);
      this.showReusableSections.set(false);
    } catch {
      this.notify('The folder could not be imported. No source content was changed.');
      await this.refreshCurrentCourse();
    } finally {
      this.reusingContent.set(false);
    }
  }

  private copySectionLocally(targetCourseId: string, section: Section): void {
    const newSection = this.courseService.addSection(targetCourseId, section.title);
    if (!newSection) return;
    for (const lecture of section.lectures) {
      const newLecture = this.courseService.addLecture(targetCourseId, newSection.id, {
        title: lecture.title,
        description: lecture.description,
        price: lecture.price,
      });
      if (!newLecture) continue;
      for (const item of lecture.items) {
        this.courseService.addLessonItem(targetCourseId, newLecture.id, {
          type: item.type,
          title: item.title,
          duration: item.duration,
          videoId: item.videoId,
          videoUrl: item.videoUrl,
          fileUrl: item.fileUrl,
          description: item.description,
          fileName: item.fileName,
          fileSize: item.fileSize,
          articleContent: item.articleContent,
          instructions: item.instructions,
          dueDate: item.dueDate,
          maxScore: item.maxScore,
          questionCount: item.questionCount,
          passScore: item.passScore,
          status: item.status,
          quiz: item.quiz,
        });
      }
    }
  }

  async reuseLesson(sourceCourseId: string, sourceLessonId: string, sourceTitle: string): Promise<void> {
    const target = this.course();
    const lectureId = this.importTargetLectureId() ?? this.lessonPickerLectureId();
    if (!target || !lectureId || this.reusingContent()) return;
    const lecture = this.findLecture(lectureId);
    if (!lecture) return;
    const nestedSectionId = this.lessonPickerSectionId();
    const sectionName = nestedSectionId
      ? (lecture.sections?.find((entry) => entry.id === nestedSectionId)?.title ?? lecture.title)
      : lecture.title;
    const folderTitle = this.importTargetFolderTitle() || sectionName;
    const position =
      target.sections.reduce(
        (sum, section) => sum + section.lectures.reduce((n, entry) => n + entry.items.length, 0),
        0,
      ) + 1;
    this.reusingContent.set(true);
    try {
      if (target.source !== 'api') {
        const source = this.courseService.getCourseById(sourceCourseId);
        const item = source?.sections
          .flatMap((section) => section.lectures)
          .flatMap((entry) => entry.items)
          .find((entry) => entry.id === sourceLessonId);
        if (!item) {
          this.notify('Could not find the lesson to import.');
          return;
        }
        this.courseService.addLessonItem(target.id, lecture.id, {
          type: item.type,
          title: item.title,
          duration: item.duration,
          videoId: item.videoId,
          videoUrl: item.videoUrl,
          fileUrl: item.fileUrl,
          description: item.description,
          fileName: item.fileName,
          fileSize: item.fileSize,
          articleContent: item.articleContent,
          instructions: item.instructions,
          dueDate: item.dueDate,
          maxScore: item.maxScore,
          questionCount: item.questionCount,
          passScore: item.passScore,
          status: item.status,
          quiz: item.quiz,
        });
      } else {
        await this.api.reuseLesson(target.id, {
          sourceCourseId,
          sourceLessonId,
          sectionName,
          position,
        });
        await this.refreshCurrentCourse();
      }
      this.cancelLessonPicker();
      this.closeImportLessons();
      this.notify(`Imported "${sourceTitle}" into ${folderTitle}.`);
    } catch {
      this.notify('Could not import this lesson.');
    } finally {
      this.reusingContent.set(false);
    }
  }

  openSection(sectionId: string): void {
    this.closeSectionForms();
    this.activeSectionId.set(sectionId);
  }

  closeSection(): void {
    this.closeSectionForms();
    this.activeSectionId.set(null);
  }

  private closeSectionForms(): void {
    this.cancelLectureEdit();
    this.cancelLessonPicker();
    this.cancelLectureSectionEdit();
    this.closeImportLessons();
    this.cancelSectionEdit();
  }

  editSection(sectionId: string, title: string): void {
    this.editingSectionId.set(sectionId);
    this.showSectionForm.set(true);
    this.sectionTitleControl.setValue(title);
  }

  startAddSection(): void {
    this.editingSectionId.set(null);
    this.showSectionForm.set(true);
    this.sectionTitleControl.reset('');
  }

  cancelSectionEdit(): void {
    this.editingSectionId.set(null);
    this.showSectionForm.set(false);
    this.sectionTitleControl.reset('');
  }

  sectionLessonCount(section: Section): number {
    return section.lectures.reduce((sum, lecture) => sum + lecture.items.length, 0);
  }

  courseLessonCount(course: Course): number {
    return course.sections.reduce((sum, section) => sum + this.sectionLessonCount(section), 0);
  }

  courseFolderCount(course: Course): number {
    return course.sections.length;
  }

  openImportLessons(lectureId: string): void {
    this.cancelLessonPicker();
    this.importTargetLectureId.set(lectureId);
    this.showImportLessons.set(true);
  }

  closeImportLessons(): void {
    this.showImportLessons.set(false);
    this.importTargetLectureId.set(null);
  }

  addLessonToFolder(section: Section): void {
    const lecture = this.ensureFolderLecture(section);
    if (!lecture) return;
    this.openLessonPicker(lecture.id);
  }

  importLessonsToFolder(section: Section): void {
    const lecture = this.ensureFolderLecture(section);
    if (!lecture) return;
    this.openImportLessons(lecture.id);
  }

  private ensureFolderLecture(section: Section): Lecture | null {
    if (section.lectures.length) return section.lectures[0];
    const course = this.course();
    if (!course || this.isRemote()) return null;
    return this.courseService.addLecture(course.id, section.id, {
      title: section.title,
      description: '',
      price: null,
    });
  }

  async deleteSection(sectionId: string, title: string): Promise<void> {
    const course = this.course();
    if (!course || !window.confirm(`Delete "${title}" and all of its lectures?`)) return;

    if (this.isRemote()) {
      const section = course.sections.find((entry) => entry.id === sectionId);
      const items = section?.lectures.flatMap((lecture) => lecture.items) ?? [];
      try {
        await Promise.all(items.map((item) => this.api.deleteLesson(course.id, item.id)));
        if (items.length) await this.refreshCurrentCourse();
        else this.courseService.deleteSection(course.id, sectionId);
        this.notify(`Deleted folder "${title}".`);
        this.resetDeletedSection(sectionId);
      } catch {
        this.notify('Could not delete the folder.');
      }
      return;
    }

    if (this.courseService.deleteSection(course.id, sectionId)) {
      this.notify(`Deleted folder "${title}".`);
      this.resetDeletedSection(sectionId);
    }
  }

  private resetDeletedSection(sectionId: string): void {
    if (this.editingSectionId() === sectionId) this.cancelSectionEdit();
    if (this.activeSectionId() === sectionId) this.closeSection();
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
    if (this.isRemote()) return;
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
    if (this.isRemote()) return;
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

  isLessonPickerOpen(lectureId: string, sectionId: string | null = null): boolean {
    return (
      this.lessonPickerLectureId() === lectureId &&
      this.lessonPickerSectionId() === sectionId
    );
  }

  cancelLessonPicker(): void {
    this.lessonPickerLectureId.set(null);
    this.lessonPickerSectionId.set(null);
  }

  startLesson(lectureId: string, type: LessonEditorType): void {
    const course = this.course();
    if (!course) return;
    const sectionId = this.lessonPickerSectionId();
    const folderId = this.activeSectionId();
    this.cancelLessonPicker();
    const queryParams: Record<string, string> = {};
    if (sectionId) queryParams['section'] = sectionId;
    if (folderId) queryParams['folder'] = folderId;
    void this.router.navigate(
      this.isAdminStudio()
        ? ['/admin', 'courses', course.id, 'studio', 'lectures', lectureId, 'lessons', 'new', type]
        : ['/instructor-portal', 'courses', course.id, 'lectures', lectureId, 'lessons', 'new', type],
      Object.keys(queryParams).length ? { queryParams } : {},
    );
  }

  openEditItem(lectureId: string, item: LessonItem): void {
    const course = this.course();
    if (!course) return;
    const folderId = this.activeSectionId();
    void this.router.navigate(
      [
        ...(this.isAdminStudio()
          ? ['/admin', 'courses', course.id, 'studio']
          : ['/instructor-portal', 'courses', course.id]),
        'lectures',
        lectureId,
        'lessons',
        item.id,
        'edit',
      ],
      folderId ? { queryParams: { folder: folderId } } : {},
    );
  }

  onCourseImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.imageUploadError.set('Choose an image file from your device.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.imageUploadError.set('The course image must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.imageUploadError.set('Could not read that image. Try another file.');
        return;
      }
      this.imageUploadError.set(null);
      this.courseForm.controls.image.setValue(reader.result);
      this.courseForm.controls.image.markAsDirty();
      this.courseForm.controls.image.markAsTouched();
    };
    reader.onerror = () => {
      this.imageUploadError.set('Could not read that image. Try another file.');
    };
    reader.readAsDataURL(file);
  }

  async moveItem(lectureId: string, itemId: string, direction: 'up' | 'down'): Promise<void> {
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

    if (this.isRemote()) {
      const ordered = course.sections.flatMap((section) =>
        section.lectures.flatMap((entry) => entry.items),
      );
      const firstIndex = ordered.findIndex((entry) => entry.id === itemId);
      const secondIndex = ordered.findIndex((entry) => entry.id === neighbour.item.id);
      if (firstIndex === -1 || secondIndex === -1) return;
      try {
        await this.api.updateLesson(course.id, itemId, { position: secondIndex + 1 });
        await this.api.updateLesson(course.id, neighbour.item.id, { position: firstIndex + 1 });
        await this.refreshCurrentCourse();
      } catch {
        this.notify('Could not reorder the lessons.');
      }
      return;
    }

    this.courseService.swapLessonItems(course.id, lectureId, itemId, neighbour.item.id);
  }

  moveItemToSection(lectureId: string, itemId: string, sectionId: string): void {
    const course = this.course();
    if (!course || this.isRemote()) return;
    this.courseService.moveLessonItemToSection(course.id, lectureId, itemId, sectionId || null);
    const title = this.findLecture(lectureId)?.sections?.find((entry) => entry.id === sectionId);
    this.notify(title ? `Moved to "${title.title}".` : 'Moved out of its section.');
  }

  async removeItem(lectureId: string, itemId: string): Promise<void> {
    const course = this.course();
    if (!course || !window.confirm('Remove this lesson?')) return;
    if (this.isRemote()) {
      try {
        await this.api.deleteLesson(course.id, itemId);
        await this.refreshCurrentCourse();
        this.notify('Lesson removed.');
      } catch {
        this.notify('Could not remove the lesson.');
      }
      return;
    }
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
    if (this.isRemote()) return;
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
    if (!course || this.isRemote()) return;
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
