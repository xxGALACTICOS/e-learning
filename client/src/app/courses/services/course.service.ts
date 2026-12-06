import { Injectable } from '@angular/core';
import { Course } from '../models/course.model';
import { Section } from '../models/course-section.model';
import { Lecture } from '../../lectures/models/lecture.model';
import { LessonItem } from '../../lessons/models/lesson.model';

const DEMO_VIDEO_ID = 'bka20Q9TN6M';

function buildItems(lectureId: string, title: string): LessonItem[] {
  return [
    { id: `${lectureId}-lesson-0`, type: 'video', title, duration: 10, videoId: DEMO_VIDEO_ID },
    {
      id: `${lectureId}-lesson-1`,
      type: 'video',
      title: `${title} — worked examples`,
      duration: 13,
      videoId: DEMO_VIDEO_ID,
    },
    {
      id: `${lectureId}-lesson-2`,
      type: 'video',
      title: `${title} — guided practice`,
      duration: 16,
      videoId: DEMO_VIDEO_ID,
    },
    {
      id: `${lectureId}-lesson-3`,
      type: 'quiz',
      title: `Quiz on ${title}`,
      duration: 24,
      videoId: DEMO_VIDEO_ID,
    },
  ];
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

function buildSections(courseId: string, lessons: string[]): Section[] {
  const half = Math.ceil(lessons.length / 2);

  const createLecture = (title: string, index: number): Lecture => {
    const id = `${courseId}-lecture-${index}`;
    const items = buildItems(id, title);
    const totalMinutes = items.reduce((total, item) => total + item.duration, 0);

    return {
      id,
      title,
      description: `A complete walkthrough of ${title.toLowerCase()} with clear explanations, worked examples, and practice questions.`,
      publishedAt: 'Friday, December 04, 2026',
      duration: formatDuration(totalMinutes),
      price: index % 4 === 3 ? null : 80,
      items,
    };
  };

  return [
    {
      id: `${courseId}-term-1`,
      title: 'Term One',
      lectures: lessons.slice(0, half).map(createLecture),
    },
    {
      id: `${courseId}-term-2`,
      title: 'Term Two',
      lectures: lessons.slice(half).map((title, index) => createLecture(title, index + half)),
    },
  ];
}

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly courses: Course[] = [
    {
      id: '1',
      image:
        'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85',
      title: 'Mathematics',
      instructor: 'Ahmed Mohamed',
      year: '3rd Secondary',
      description:
        'Build your understanding of key mathematics concepts through clear lessons and guided practice.',
      subject: 'Mathematics',
      isPurchased: false,
      sections: buildSections('1', [
        'Algebraic foundations',
        'Functions and graphs',
        'Trigonometric identities',
        'Differentiation',
        'Applications and problem solving',
        'Practice and review',
      ]),
    },
    {
      id: '2',
      image:
        'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=85',
      title: 'Physics',
      instructor: 'Mohamed Ali',
      year: '2nd Secondary',
      description:
        'Explore essential physics principles and learn to apply them through worked examples and practice.',
      subject: 'Physics',
      isPurchased: false,
      sections: buildSections('2', [
        'Motion and forces',
        'Work, energy, and power',
        'Momentum',
        'Circular motion',
        'Waves and applications',
        'Practice and review',
      ]),
    },
    {
      id: '3',
      image: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
      title: '(Online) English - Eazy Englizy',
      instructor: 'Mr Ibrahim Farid',
      year: '3rd Secondary',
      description:
        'Strengthen your English skills with focused lessons in grammar, reading, writing, and communication.',
      subject: 'English',
      isPurchased: false,
      sections: buildSections('3', [
        'Grammar essentials',
        'Vocabulary building',
        'Reading strategies',
        'Listening practice',
        'Writing with confidence',
        'Speaking practice',
      ]),
    },
    {
      id: '4',
      image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
      title: 'Chemistry',
      instructor: 'Sara Hassan',
      year: '1st Secondary',
      description:
        'Learn core chemistry topics with straightforward explanations, examples, and revision exercises.',
      subject: 'Chemistry',
      isPurchased: false,
      sections: buildSections('4', [
        'Atomic structure',
        'Periodic trends',
        'Chemical bonding',
        'Chemical reactions',
        'Moles and calculations',
        'Practice and review',
      ]),
    },
  ];

  getCourses(): Course[] {
    return this.courses;
  }

  getCourseById(id: string): Course | undefined {
    return this.courses.find((course) => course.id === id);
  }
}
