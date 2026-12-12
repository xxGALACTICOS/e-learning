import { Lecture } from '../../../lectures/models/lecture.model';
import { LessonNav } from './lesson-nav';

describe('LessonNav', () => {
  it('only exposes published lesson items to students', () => {
    const component = new LessonNav();
    component.lecture = {
      id: 'lecture-1',
      title: 'Geometry',
      description: '',
      publishedAt: '',
      duration: '20m',
      price: null,
      items: [
        { id: 'video-live', type: 'video', title: 'Live video', duration: 10 },
        { id: 'video-draft', type: 'video', title: 'Draft video', duration: 10, status: 'Draft' },
        { id: 'quiz-live', type: 'quiz', title: 'Live quiz', duration: 10 },
        { id: 'quiz-draft', type: 'quiz', title: 'Draft quiz', duration: 10, status: 'Draft' },
      ],
    } satisfies Lecture;

    expect(component.videos.map((item) => item.id)).toEqual(['video-live']);
    expect(component.homework.map((item) => item.id)).toEqual(['quiz-live']);
  });
});
