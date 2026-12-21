import { Course, CourseStatus } from '../models/course.model';
import { Section } from '../models/course-section.model';
import { Lecture } from '../../lectures/models/lecture.model';
import { LessonItem } from '../../lessons/models/lesson.model';
import {
  ApiCourse,
  ApiCourseStatus,
  ApiCourseWithLessons,
  ApiGrade,
  ApiLessonDetail,
} from './course-api.models';

const GRADE_TO_LABEL: Record<ApiGrade, string> = {
  PRIMARY_3: 'الثالث الابتدائي',
  PRIMARY_4: 'الرابع الابتدائي',
  PRIMARY_5: 'الخامس الابتدائي',
  PRIMARY_6: 'السادس الابتدائي',
  PREP_1: 'الأول الإعدادي',
  PREP_2: 'الثاني الإعدادي',
  PREP_3: 'الثالث الإعدادي',
  SEC_1: 'الأول الثانوي',
  SEC_2: 'الثاني الثانوي',
  SEC_3: 'الثالث الثانوي',
};

const LEGACY_GRADE_LABELS: Record<string, ApiGrade> = {
  '3rd Primary': 'PRIMARY_3',
  '4th Primary': 'PRIMARY_4',
  '5th Primary': 'PRIMARY_5',
  '6th Primary': 'PRIMARY_6',
  '1st Prep': 'PREP_1',
  '2nd Prep': 'PREP_2',
  '3rd Prep': 'PREP_3',
  '1st Secondary': 'SEC_1',
  '2nd Secondary': 'SEC_2',
  '3rd Secondary': 'SEC_3',
};

const LABEL_TO_GRADE: Record<string, ApiGrade> = {
  ...LEGACY_GRADE_LABELS,
  ...Object.fromEntries(Object.entries(GRADE_TO_LABEL).map(([grade, label]) => [label, grade])),
  ...Object.fromEntries(Object.keys(GRADE_TO_LABEL).map((grade) => [grade, grade])),
} as Record<string, ApiGrade>;

export function toApiGrade(label: string): ApiGrade {
  const grade = LABEL_TO_GRADE[label];
  if (!grade) throw new Error(`Unsupported academic grade: ${label}`);
  return grade;
}

export function toCourseStatus(status?: ApiCourseStatus | null): CourseStatus {
  switch (status) {
    case 'DRAFT':
      return 'Draft';
    case 'ARCHIVED':
      return 'Archived';
    case 'PUBLISHED':
    default:
      return 'Published';
  }
}

export function toApiCourseStatus(status: CourseStatus): ApiCourseStatus {
  switch (status) {
    case 'Draft':
      return 'DRAFT';
    case 'Archived':
      return 'ARCHIVED';
    default:
      return 'PUBLISHED';
  }
}

export function toCourseViewModel(api: ApiCourse): Course {
  return {
    id: api.id,
    title: api.name,
    description: api.description,
    year: GRADE_TO_LABEL[api.grade] ?? api.grade,
    image: api.coverImage ?? '',
    subject: api.subject ?? '',
    instructor: api.teacherName ?? '',
    price: api.price,
    updatedAt: api.updatedAt ?? api.createdAt ?? undefined,
    status: toCourseStatus(api.status),
    enrolledStudents: undefined,
    isPurchased: false,
    sections: [],
  };
}

function toLessonItem(lesson: ApiLessonDetail): LessonItem {
  let type: LessonItem['type'];
  switch (lesson.type) {
    case 'QUIZ': type = 'quiz'; break;
    case 'HOMEWORK': type = 'homework'; break;
    case 'ATTACHMENT':
      // The current UI's file-material type is PDF; do not invent article content.
      type = 'pdf';
      break;
    case 'TUTORIAL':
      type = lesson.contentType?.toLowerCase().includes('pdf') ? 'pdf' : 'video';
      break;
  }

  const youtubeId = lesson.url?.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/,
  )?.[1];

  return {
    id: lesson.id,
    sectionId: lesson.sectionId,
    type,
    title: lesson.name,
    duration: 1,
    description: lesson.description,
    videoId: youtubeId,
    videoUrl: type === 'video' && !youtubeId ? (lesson.url ?? undefined) : undefined,
    fileUrl: type === 'pdf' || type === 'homework' ? (lesson.url ?? undefined) : undefined,
    fileName: lesson.objectKey?.split('/').pop(),
    fileSize: lesson.sizeBytes == null ? undefined : formatBytes(lesson.sizeBytes),
    contentType: lesson.contentType ?? undefined,
    materialUrl: lesson.url ?? undefined,
    instructions: type === 'homework' ? lesson.description : undefined,
    status: 'Published',
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}


export function toCourseWithLessonsViewModel(api: ApiCourseWithLessons): Course {
  const apiSections = api.sections?.length
    ? api.sections
    : [...new Map(api.lessons.map((lesson, index) => [lesson.sectionId, {
        id: lesson.sectionId,
        courseId: api.id,
        name: lesson.sectionName || 'عام',
        position: index + 1,
      }])).values()];
  const sections: Section[] = [...apiSections]
    .sort((a, b) => a.position - b.position)
    .map((section) => {
      const items = [...api.lessons]
        .filter((lesson) => lesson.sectionId === section.id)
        .sort((a, b) => a.position - b.position)
        .map(toLessonItem);
      const compatibilityContainer: Lecture = {
        id: section.id,
        title: section.name,
        description: '',
        publishedAt: api.updatedAt ?? api.createdAt ?? '',
        duration: `${items.length} ${items.length === 1 ? 'درس' : 'دروس'}`,
        price: null,
        items,
      };
      return { id: section.id, title: section.name, lectures: [compatibilityContainer] };
    });

  return { ...toCourseViewModel(api), sections };
}
