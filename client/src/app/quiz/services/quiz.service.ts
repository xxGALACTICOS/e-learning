import { Injectable, computed, signal } from '@angular/core';
import { Quiz, QuizAnswers, QuizQuestion } from '../models/quiz.model';

const CHOICE_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
const MIN_CHOICES = 2;
const MAX_CHOICES = 6;

function createId(prefix: string): string {
  const suffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${suffix}`;
}

function buildBlankQuestion(): QuizQuestion {
  const questionId = createId('question');
  return {
    id: questionId,
    prompt: '',
    imageUrl: null,
    points: 1,
    choices: CHOICE_LABELS.slice(0, 4).map((label) => ({
      id: createId('choice'),
      label,
      text: '',
    })),
    correctChoiceId: null,
  };
}

@Injectable({
  providedIn: 'root',
})
export class QuizService {
  private readonly quizState = signal<Quiz>({ id: '', title: '', courseTitle: '', durationSeconds: 1800, questions: [] });
  private readonly answersState = signal<QuizAnswers>({});

  readonly quiz = this.quizState.asReadonly();
  readonly answers = this.answersState.asReadonly();

  readonly questions = computed(() => this.quizState().questions);
  readonly totalPoints = computed(() =>
    this.quizState().questions.reduce((total, question) => total + question.points, 0),
  );
  readonly answeredCount = computed(
    () =>
      this.quizState().questions.filter((question) => !!this.answersState()[question.id]).length,
  );
  readonly correctCount = computed(
    () =>
      this.quizState().questions.filter(
        (question) => this.answersState()[question.id] === question.correctChoiceId,
      ).length,
  );

  updatePrompt(questionId: string, prompt: string): void {
    this.updateQuestion(questionId, (question) => ({ ...question, prompt }));
  }

  updateTitle(title: string): void {
    this.quizState.update((quiz) => ({ ...quiz, title }));
  }

  loadQuiz(quiz: Quiz): void {
    this.quizState.set(structuredClone(quiz));
    this.answersState.set({});
  }

  startNewQuiz(title: string, courseTitle = '', durationMinutes = 30): void {
    const quiz: Quiz = {
      id: createId('quiz'),
      title,
      courseTitle,
      durationSeconds: Math.max(1, Math.round(durationMinutes)) * 60,
      questions: [buildBlankQuestion()],
    };
    this.quizState.set(quiz);
    this.answersState.set({});
  }

  updateImage(questionId: string, imageUrl: string | null): void {
    this.updateQuestion(questionId, (question) => ({ ...question, imageUrl }));
  }

  updatePoints(questionId: string, points: number): void {
    const safePoints = Number.isFinite(points) ? Math.max(1, Math.round(points)) : 1;
    this.updateQuestion(questionId, (question) => ({ ...question, points: safePoints }));
  }

  updateChoiceText(questionId: string, choiceId: string, text: string): void {
    this.updateQuestion(questionId, (question) => ({
      ...question,
      choices: question.choices.map((choice) =>
        choice.id === choiceId ? { ...choice, text } : choice,
      ),
    }));
  }

  setCorrectChoice(questionId: string, choiceId: string): void {
    this.updateQuestion(questionId, (question) => ({
      ...question,
      correctChoiceId: question.correctChoiceId === choiceId ? null : choiceId,
    }));
  }

  addChoice(questionId: string): void {
    this.updateQuestion(questionId, (question) => {
      if (question.choices.length >= MAX_CHOICES) return question;
      const index = question.choices.length;
      return {
        ...question,
        choices: [
          ...question.choices,
          {
            id: createId('choice'),
            label: CHOICE_LABELS[index] ?? String(index + 1),
            text: '',
          },
        ],
      };
    });
  }

  removeChoice(questionId: string, choiceId: string): void {
    this.updateQuestion(questionId, (question) => {
      if (question.choices.length <= MIN_CHOICES) return question;
      const choices = question.choices
        .filter((choice) => choice.id !== choiceId)
        .map((choice, index) => ({ ...choice, label: CHOICE_LABELS[index] ?? String(index + 1) }));
      return {
        ...question,
        choices,
        correctChoiceId: question.correctChoiceId === choiceId ? null : question.correctChoiceId,
      };
    });
  }

  addQuestion(): string {
    const question = buildBlankQuestion();
    this.quizState.update((quiz) => ({ ...quiz, questions: [...quiz.questions, question] }));
    return question.id;
  }

  removeQuestion(questionId: string): void {
    this.quizState.update((quiz) => {
      if (quiz.questions.length <= 1) return quiz;
      return {
        ...quiz,
        questions: quiz.questions.filter((question) => question.id !== questionId),
      };
    });
    this.answersState.update((answers) => {
      if (!(questionId in answers)) return answers;
      const next = { ...answers };
      delete next[questionId];
      return next;
    });
  }

  setDurationMinutes(minutes: number): void {
    const safeMinutes = Number.isFinite(minutes)
      ? Math.min(240, Math.max(1, Math.round(minutes)))
      : 30;
    this.quizState.update((quiz) => ({ ...quiz, durationSeconds: safeMinutes * 60 }));
  }

  answer(questionId: string, choiceId: string): void {
    this.answersState.update((answers) => ({ ...answers, [questionId]: choiceId }));
  }

  resetAnswers(): void {
    this.answersState.set({});
  }

  private updateQuestion(
    questionId: string,
    updater: (question: QuizQuestion) => QuizQuestion,
  ): void {
    this.quizState.update((quiz) => ({
      ...quiz,
      questions: quiz.questions.map((question) =>
        question.id === questionId ? updater(question) : question,
      ),
    }));
  }
}
