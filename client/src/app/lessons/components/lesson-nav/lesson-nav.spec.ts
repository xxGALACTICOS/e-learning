import { LessonNav } from './lesson-nav';

describe('LessonNav', () => {
  it('only exposes published lesson items to students, grouped by section', () => {
    const component = new LessonNav();
    component.courseId = 'course-1';
    component.sections = [
      {
        id: 'section-1',
        title: 'Geometry',
        items: [
          { id: 'video-live', type: 'video', title: 'Live video', duration: 10 },
          { id: 'video-draft', type: 'video', title: 'Draft video', duration: 10, status: 'Draft' },
          { id: 'quiz-live', type: 'quiz', title: 'Live quiz', duration: 10 },
          { id: 'quiz-draft', type: 'quiz', title: 'Draft quiz', duration: 10, status: 'Draft' },
        ],
      },
      {
        id: 'section-empty',
        title: 'Empty section',
        items: [
          { id: 'draft-only', type: 'video', title: 'Draft only', duration: 10, status: 'Draft' },
        ],
      },
    ];

    expect(component.visibleSections.map((section) => section.title)).toEqual(['Geometry']);
    expect(component.visibleSections[0].items.map((item) => item.id)).toEqual([
      'video-live',
      'quiz-live',
    ]);
  });

  it('labels quizzes separately from homework and exposes descriptive icons', () => {
    const component = new LessonNav();

    expect(component.labelForType('quiz')).toBe('Quiz');
    expect(component.iconForType('quiz')).toBe('heroQuestionMarkCircleMicro');
    expect(component.labelForType('homework')).toBe('Homework upload');
    expect(component.iconForType('homework')).toBe('heroInboxArrowDownMicro');
  });

  it('toggles section collapse state independently', () => {
    const component = new LessonNav();

    expect(component.isExpanded('section-1')).toBe(true);
    component.toggleSection('section-1');
    expect(component.isExpanded('section-1')).toBe(false);
    expect(component.isExpanded('section-2')).toBe(true);
    component.toggleSection('section-1');
    expect(component.isExpanded('section-1')).toBe(true);
  });
});
