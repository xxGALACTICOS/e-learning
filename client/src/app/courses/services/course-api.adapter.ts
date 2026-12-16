import { Course, CourseStatus } from '../models/course.model';
import { Section } from '../models/course-section.model';
import { Lecture } from '../../lectures/models/lecture.model';
import { LessonItem } from '../../lessons/models/lesson.model';
import {
  ApiCourse,
  ApiCourseStatus,
  ApiCourseWithLessons,
  ApiGrade,
  ApiLesson,
  ApiPublicCourse,
  ApiSubject,
} from '../models/course-api.model';

export const GRADE_TO_YEAR: Record<ApiGrade, string> = {
  PREP_1: '1st Prep',
  PREP_2: '2nd Prep',
  PREP_3: '3rd Prep',
  SEC_1: '1st Secondary',
  SEC_2: '2nd Secondary',
  SEC_3: '3rd Secondary',
};

export const YEAR_TO_GRADE: Record<string, ApiGrade> = Object.fromEntries(
  Object.entries(GRADE_TO_YEAR).map(([grade, year]) => [year, grade as ApiGrade]),
);

export const SUBJECT_TO_DISPLAY: Record<ApiSubject, string> = {
  MATHEMATICS: 'Mathematics',
  ARABIC: 'Arabic',
  ENGLISH: 'English',
  SCIENCE: 'Science',
  SOCIAL_STUDIES: 'Social Studies',
};

export const DISPLAY_TO_SUBJECT: Record<string, ApiSubject> = Object.fromEntries(
  Object.entries(SUBJECT_TO_DISPLAY).map(([subject, label]) => [label, subject as ApiSubject]),
);

export const SUBJECT_OPTIONS = Object.values(SUBJECT_TO_DISPLAY);

const STATUS_TO_UI: Record<ApiCourseStatus, CourseStatus> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
};

const STATUS_TO_API: Record<CourseStatus, ApiCourseStatus> = {
  Draft: 'DRAFT',
  Published: 'PUBLISHED',
  Archived: 'ARCHIVED',
};

export function apiStatusFromUi(status: CourseStatus | undefined): ApiCourseStatus {
  return STATUS_TO_API[status ?? 'Published'] ?? 'PUBLISHED';
}

export function uiStatusFromApi(status: ApiCourseStatus | undefined): CourseStatus {
  return STATUS_TO_UI[status ?? 'PUBLISHED'] ?? 'Published';
}

export function gradeFromYear(year: string): ApiGrade | null {
  return YEAR_TO_GRADE[year] ?? null;
}

export function subjectFromDisplay(subject: string): ApiSubject | null {
  return DISPLAY_TO_SUBJECT[subject.trim()] ?? null;
}

const SECTION_ID_PREFIX = 'sec:';
const LECTURE_ID_PREFIX = 'lec:';

export function sectionIdFor(sectionName: string): string {
  return `${SECTION_ID_PREFIX}${sectionName}`;
}

export function lectureIdFor(sectionName: string): string {
  return `${LECTURE_ID_PREFIX}${sectionName}`;
}

export function sectionNameFromLectureId(lectureId: string): string | null {
  return lectureId.startsWith(LECTURE_ID_PREFIX)
    ? lectureId.slice(LECTURE_ID_PREFIX.length)
    : null;
}

function parseYouTubeId(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i,
  );
  return match?.[1];
}

function formatDuration(minutes: number): string {
  if (!minutes) return '0m';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fileNameFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const path = new URL(url).pathname;
    return decodeURIComponent(path.split('/').filter(Boolean).pop() ?? '');
  } catch {
    return undefined;
  }
}

function adaptApiLesson(lesson: ApiLesson): LessonItem {
  const base = {
    id: lesson.id,
    title: lesson.name,
    description: lesson.description || undefined,
    status: lesson.published ? ('Published' as const) : ('Draft' as const),
  };

  if (lesson.type === 'QUIZ') {
    return {
      ...base,
      type: 'quiz',
      duration: 30,
      questionCount: undefined,
    };
  }

  // Backend detail responses expose `url`/`objectKey`; older fixtures and
  // fallbacks may still carry `externalUrl`/`content`.
  const resolvedUrl = lesson.url ?? lesson.externalUrl ?? undefined;

  if (lesson.type === 'HOMEWORK') {
    let metadata: { instructions?: string; dueDate?: string; maxScore?: number } = {};
    try {
      metadata = lesson.content
        ? (JSON.parse(lesson.content) as typeof metadata)
        : {};
    } catch {
      metadata = { instructions: lesson.content ?? undefined };
    }
    return {
      ...base,
      type: 'homework',
      duration: 1,
      instructions: metadata.instructions ?? lesson.description,
      dueDate: metadata.dueDate,
      maxScore: metadata.maxScore ?? 20,
      uploaded: !!lesson.materialId,
    };
  }

  const uploaded = !!lesson.materialId;

  if (lesson.type === 'TUTORIAL') {
    const videoUrl = resolvedUrl;
    return {
      ...base,
      type: 'video',
      duration: 10,
      videoUrl,
      videoId: parseYouTubeId(videoUrl),
      fileUrl: resolvedUrl,
      contentType: lesson.contentType ?? undefined,
      uploaded,
    };
  }

  // ATTACHMENT: either an article (text content), a PDF material link, or an
  // uploaded PDF whose material URL is resolved from the detail response.
  const fileUrl = resolvedUrl;
  const content = lesson.content ?? undefined;
  const isPdfLink = !!fileUrl && /\.pdf(\?|#|$)/i.test(fileUrl);
  const isPdfContent = (lesson.contentType ?? '').toLowerCase().includes('pdf');
  const isPdf = isPdfLink || isPdfContent || (uploaded && !content);
  return {
    ...base,
    type: isPdf ? 'pdf' : 'article',
    duration: 8,
    fileUrl,
    fileName: fileNameFromUrl(fileUrl),
    fileSize: lesson.sizeBytes ? `${lesson.sizeBytes}` : undefined,
    articleContent: content,
    uploaded,
  };
}

export function adaptApiCourse(
  course: ApiCourse | ApiCourseWithLessons | ApiPublicCourse,
  lessons: ApiLesson[],
): Course {
  const ordered = [...lessons].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name),
  );

  const groups = new Map<string, ApiLesson[]>();
  for (const lesson of ordered) {
    const sectionName = lesson.sectionName?.trim() || 'Lessons';
    const bucket = groups.get(sectionName);
    if (bucket) bucket.push(lesson);
    else groups.set(sectionName, [lesson]);
  }

  const sections: Section[] = [];
  for (const [sectionName, sectionLessons] of groups) {
    const items = sectionLessons.map(adaptApiLesson);
    const totalMinutes = items.reduce((sum, item) => sum + item.duration, 0);
    const lecture: Lecture = {
      id: lectureIdFor(sectionName),
      title: sectionName,
      description: '',
      publishedAt: formatDate(course.createdAt),
      duration: formatDuration(totalMinutes),
      price: null,
      items,
    };
    sections.push({
      id: sectionIdFor(sectionName),
      title: sectionName,
      lectures: [lecture],
    });
  }

  return {
    id: course.id,
    title: course.name,
    description: course.description,
    image: course.coverImage ?? '',
    instructor: course.instructorName ?? '',
    year: GRADE_TO_YEAR[course.grade] ?? course.grade,
    grade: course.grade,
    subject: course.subject ? (SUBJECT_TO_DISPLAY[course.subject] ?? course.subject) : '',
    code: course.code ?? undefined,
    term: sections[0]?.title,
    status: uiStatusFromApi(course.status),
    price: course.price,
    enrolledStudents: 0,
    updatedAt: formatDate(course.updatedAt),
    isPurchased: false,
    source: 'api',
    lessonCount: course.lessonCount,
    sections,
  };
}

export function nextLessonPosition(course: Course): number {
  let count = 0;
  for (const section of course.sections) {
    for (const lecture of section.lectures) {
      count += lecture.items.length;
    }
  }
  return count + 1;
}
