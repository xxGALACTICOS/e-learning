import { Quiz, QuizChoice, QuizQuestion } from '../models/quiz.model';

const CHOICE_LABELS = ['A', 'B', 'C', 'D'];

function buildChoices(questionId: string, texts: string[]): QuizChoice[] {
  return texts.map((text, index) => ({
    id: `${questionId}-choice-${index + 1}`,
    label: CHOICE_LABELS[index] ?? String(index + 1),
    text,
  }));
}

function buildQuestion(
  id: string,
  prompt: string,
  options: string[],
  correctOptionIndex: number,
  imageUrl: string | null = null,
  points = 1,
): QuizQuestion {
  const choices = buildChoices(id, options);
  return {
    id,
    prompt,
    imageUrl,
    points,
    choices,
    correctChoiceId: choices[correctOptionIndex]?.id ?? null,
  };
}

export const MOCK_QUIZ: Quiz = {
  id: 'quiz-algebra-functions',
  title: 'Algebra & Functions Quiz',
  courseTitle: 'Algebra & Functions',
  durationSeconds: 90 * 60,
  questions: [
    buildQuestion(
      'question-1',
      'The graph shows the function y = x² − 4x + 3. At which values of x does the parabola cross the x-axis?',
      ['x = −1 and x = −3', 'x = 1 and x = 3', 'x = 0 and x = 3', 'x = 1 and x = −3'],
      1,
      '/images/quiz-question.svg',
    ),
    buildQuestion(
      'question-2',
      'Simplify the expression: (2x³)(3x⁴)',
      ['6x⁷', '5x⁷', '6x¹²', '5x¹²'],
      0,
    ),
    buildQuestion(
      'question-3',
      'Which expression is equivalent to 4(x + 3) − 2x?',
      ['6x + 3', '2x + 12', '2x + 3', '6x + 12'],
      1,
    ),
    buildQuestion(
      'question-4',
      'What is the slope of the line that passes through the points (2, 5) and (6, 13)?',
      ['1/2', '−2', '2', '8'],
      2,
    ),
    buildQuestion(
      'question-5',
      'Factor completely: x² − 9',
      ['(x − 3)(x + 3)', '(x − 9)(x + 1)', '(x − 3)²', '(x + 9)(x − 1)'],
      0,
    ),
    buildQuestion(
      'question-6',
      'If f(x) = 2x² − 5, what is the value of f(3)?',
      ['7', '13', '31', '1'],
      1,
    ),
    buildQuestion(
      'question-7',
      'Solve for x: 5 − 2x = 11',
      ['x = 3', 'x = −8', 'x = 8', 'x = −3'],
      3,
    ),
  ],
};
