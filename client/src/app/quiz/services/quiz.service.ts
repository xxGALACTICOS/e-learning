import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiQuizMaterialResponse, ApiQuizResponse } from '../../courses/models/course-api.model';
import { CourseApiService } from '../../courses/services/course-api.service';
import { Quiz, QuizAnswers, QuizQuestion } from '../models/quiz.model';

const CHOICE_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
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

function createEmptyQuiz(): Quiz {
  return {
    id: '',
    title: '',
    courseTitle: '',
    durationSeconds: 30 * 60,
    questions: [],
  };
}

@Injectable({
  providedIn: 'root',
})
export class QuizService {
  private readonly courseApi = inject(CourseApiService);
  private readonly quizState = signal<Quiz>(createEmptyQuiz());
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

  /**
   * Loads a student quiz from `GET /api/v1/lessons/{lessonId}/quiz` and maps it
   * into the shared Quiz UI model. The backend hides correct answers, so
   * `correctChoiceId` stays null and grading comes from the submit response.
   */
  async loadRemoteQuiz(
    lessonId: string,
    meta?: { title?: string; courseTitle?: string; durationSeconds?: number },
  ): Promise<ApiQuizResponse> {
    const response = await this.courseApi.getQuiz(lessonId);
    const quiz: Quiz = {
      id: `api-quiz-${lessonId}`,
      title: meta?.title?.trim() || 'Quiz',
      courseTitle: meta?.courseTitle ?? '',
      durationSeconds: meta?.durationSeconds ?? 30 * 60,
      questions: (response.questions ?? []).map((question, questionIndex) => ({
        id: `api-${lessonId}-q-${questionIndex}`,
        prompt: question.question,
        imageUrl: question.imageUrl ?? null,
        points: 1,
        choices: (question.choices ?? []).map((text, choiceIndex) => ({
          id: `api-${lessonId}-q-${questionIndex}-c-${choiceIndex}`,
          label: CHOICE_LABELS[choiceIndex] ?? String(choiceIndex + 1),
          text,
        })),
        correctChoiceId: null,
      })),
    };
    this.loadQuiz(quiz);
    return response;
  }

  /**
   * Loads a quiz lesson with its answer key for the instructor editor from
   * `GET /api/v1/courses/{courseId}/quizzes/{lessonId}`.
   */
  async loadRemoteQuizForEdit(
    courseId: string,
    lessonId: string,
    meta?: { title?: string; courseTitle?: string; durationSeconds?: number },
  ): Promise<ApiQuizMaterialResponse> {
    const response = await this.courseApi.getQuizForEdit(courseId, lessonId);
    const quiz: Quiz = {
      id: `api-quiz-${lessonId}`,
      title: meta?.title?.trim() || response.name?.trim() || 'Quiz',
      courseTitle: meta?.courseTitle ?? '',
      durationSeconds: meta?.durationSeconds ?? 30 * 60,
      questions: (response.questions ?? []).map((question, questionIndex) => {
        const choiceIds = (question.choices ?? []).map(
          (_, choiceIndex) => `api-${lessonId}-q-${questionIndex}-c-${choiceIndex}`,
        );
        const correctIndex = (question.choices ?? []).findIndex(
          (choice) => choice === question.correctAnswer,
        );
        return {
          id: `api-${lessonId}-q-${questionIndex}`,
          prompt: question.question,
          imageUrl: null,
          points: 1,
          choices: (question.choices ?? []).map((text, choiceIndex) => ({
            id: choiceIds[choiceIndex],
            label: CHOICE_LABELS[choiceIndex] ?? String(choiceIndex + 1),
            text,
          })),
          correctChoiceId: correctIndex >= 0 ? choiceIds[correctIndex] : null,
        };
      }),
    };
    this.loadQuiz(quiz);
    return response;
  }

  /** Answer texts in question order, matching the backend `answers: string[]` contract. */
  answerTexts(): string[] {
    const answers = this.answersState();
    return this.quizState().questions.map((question) => {
      const selectedId = answers[question.id];
      const choice = question.choices.find((entry) => entry.id === selectedId);
      return choice?.text ?? '';
    });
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
