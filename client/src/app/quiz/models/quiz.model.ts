export type QuizMode = 'instructor' | 'student';

export interface QuizChoice {
  id: string;
  label: string;
  text: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  imageUrl: string | null;
  points: number;
  choices: QuizChoice[];
  correctChoiceId: string | null;
}

export interface Quiz {
  id: string;
  title: string;
  courseTitle: string;
  durationSeconds: number;
  questions: QuizQuestion[];
}

export type QuizAnswers = Record<string, string>;
