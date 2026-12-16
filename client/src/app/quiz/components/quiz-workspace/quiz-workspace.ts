import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroArrowLeftMicro,
  heroCheckCircleMicro,
  heroCheckMicro,
  heroCloudArrowUpMicro,
  heroPlayMicro,
  heroPlusMicro,
  heroTrashMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { QuizChoice, QuizMode, QuizQuestion } from '../../models/quiz.model';
import { QuizService } from '../../services/quiz.service';
import { QuizSessionService } from '../../services/quiz-session.service';

const DOT_BASE =
  'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[11px] font-extrabold transition-all duration-150';
const CHOICE_ROW_BASE =
  'group flex items-center gap-3 rounded-2xl border bg-white p-2.5 transition-all duration-150';
const CHOICE_LETTER_BASE =
  'flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition-colors duration-150';
const CHOICE_RADIO_BASE =
  'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors';

@Component({
  selector: 'app-quiz-workspace',
  imports: [NgIcon, RouterLink],
  viewProviders: [
    provideIcons({
      heroArrowLeftMicro,
      heroCheckCircleMicro,
      heroCheckMicro,
      heroCloudArrowUpMicro,
      heroPlayMicro,
      heroPlusMicro,
      heroTrashMicro,
      heroXMarkMicro,
    }),
  ],
  templateUrl: './quiz-workspace.html',
})
export class QuizWorkspace {
  private readonly quizService = inject(QuizService);
  private readonly session = inject(QuizSessionService);

  readonly mode = input.required<QuizMode>();
  readonly backLink = input<string | null>(null);

  readonly quiz = this.quizService.quiz;
  readonly questions = this.quizService.questions;
  readonly answers = this.quizService.answers;
  readonly answeredCount = this.quizService.answeredCount;
  readonly totalPoints = this.quizService.totalPoints;
  readonly correctCount = this.quizService.correctCount;

  readonly selectedId = signal(this.questions()[0]?.id ?? '');
  readonly submitted = this.session.submitted;
  readonly submitting = this.session.submitting;
  readonly error = this.session.error;
  readonly started = this.session.started;
  readonly uploadError = signal<string | null>(null);
  readonly imageFailed = signal(false);
  readonly answerKeyAvailable = computed(() =>
    this.questions().some((question) => !!question.correctChoiceId),
  );
  readonly displayCorrect = computed(
    () => this.session.result()?.score ?? this.correctCount(),
  );
  readonly displayTotal = computed(
    () => this.session.result()?.totalQuestions ?? this.questions().length,
  );

  readonly selectedQuestion = computed(() => {
    const questions = this.questions();
    return questions.find((question) => question.id === this.selectedId()) ?? questions[0];
  });
  readonly selectedIndex = computed(() =>
    this.questions().findIndex((question) => question.id === this.selectedQuestion()?.id),
  );
  readonly hasImage = computed(() => !!this.selectedQuestion()?.imageUrl && !this.imageFailed());
  readonly correctChoiceLabel = computed(() => {
    const question = this.selectedQuestion();
    return (
      question?.choices.find((choice) => choice.id === question.correctChoiceId)?.label ?? null
    );
  });
  readonly allAnswered = computed(
    () => this.questions().length > 0 && this.answeredCount() === this.questions().length,
  );
  readonly progressPercent = computed(() => {
    const total = this.questions().length;
    return total === 0 ? 0 : Math.round((this.answeredCount() / total) * 100);
  });
  readonly scorePercent = computed(() => {
    const total = this.displayTotal();
    return total === 0 ? 0 : Math.round((this.displayCorrect() / total) * 100);
  });
  readonly durationMinutes = computed(() => Math.round(this.quiz().durationSeconds / 60));

  selectQuestion(questionId: string): void {
    this.selectedId.set(questionId);
    this.imageFailed.set(false);
    this.uploadError.set(null);
  }

  addQuestion(): void {
    const id = this.quizService.addQuestion();
    this.selectQuestion(id);
  }

  deleteQuestion(): void {
    const question = this.selectedQuestion();
    if (!question || this.questions().length <= 1) return;
    const index = Math.max(0, this.selectedIndex());
    if (!window.confirm(`Delete question ${index + 1}? This cannot be undone.`)) return;

    this.quizService.removeQuestion(question.id);
    const questions = this.questions();
    this.selectQuestion(questions[Math.min(index, questions.length - 1)].id);
  }

  updatePrompt(prompt: string): void {
    const question = this.selectedQuestion();
    if (question) this.quizService.updatePrompt(question.id, prompt);
  }

  updatePoints(points: string | number): void {
    const question = this.selectedQuestion();
    const parsed = Number(points);
    if (!question || !Number.isFinite(parsed)) return;
    this.quizService.updatePoints(question.id, parsed);
  }

  updateChoiceText(choiceId: string, text: string): void {
    const question = this.selectedQuestion();
    if (question) this.quizService.updateChoiceText(question.id, choiceId, text);
  }

  addChoice(): void {
    const question = this.selectedQuestion();
    if (question) this.quizService.addChoice(question.id);
  }

  removeChoice(choiceId: string): void {
    const question = this.selectedQuestion();
    if (question) this.quizService.removeChoice(question.id, choiceId);
  }

  onChoiceClick(choiceId: string): void {
    const question = this.selectedQuestion();
    if (!question) return;

    if (this.mode() === 'instructor') {
      this.quizService.setCorrectChoice(question.id, choiceId);
      return;
    }

    if (this.submitted() || !this.started()) return;
    this.quizService.answer(question.id, choiceId);
  }

  onRowActivate(event: Event, choiceId: string): void {
    if (this.mode() !== 'student') return;
    event.preventDefault();
    this.onChoiceClick(choiceId);
  }

  isChoiceSelected(choice: QuizChoice): boolean {
    const question = this.selectedQuestion();
    return !!question && this.answers()[question.id] === choice.id;
  }

  isChoiceCorrect(choice: QuizChoice): boolean {
    if (!this.answerKeyAvailable()) return false;
    return this.selectedQuestion()?.correctChoiceId === choice.id;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.readImage(file);
    input.value = '';
  }

  onImageDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.readImage(file);
  }

  removeImage(): void {
    const question = this.selectedQuestion();
    if (!question) return;
    this.quizService.updateImage(question.id, null);
    this.uploadError.set(null);
    this.imageFailed.set(false);
  }

  startQuiz(): void {
    this.session.start();
  }

  submitQuiz(): void {
    if (this.mode() !== 'student' || this.submitted() || !this.started() || !this.allAnswered()) {
      return;
    }
    void this.session.submit();
  }

  dotClass(question: QuizQuestion): string {
    const isSelected = question.id === this.selectedQuestion()?.id;
    const isAnswered = !!this.answers()[question.id];

    if (this.mode() === 'student' && this.submitted()) {
      if (!this.answerKeyAvailable()) {
        if (isSelected) return `${DOT_BASE} bg-[#4378ea] text-white ring-2 ring-[#4378ea]/25 ring-offset-2`;
        if (isAnswered) return `${DOT_BASE} bg-[#e8efff] text-[#3159b8]`;
        return `${DOT_BASE} border border-dashed border-[#cfdbee] bg-white text-gray-400`;
      }
      const isCorrect = this.answers()[question.id] === question.correctChoiceId;
      if (isCorrect) {
        return `${DOT_BASE} bg-emerald-500 text-white ${isSelected ? 'ring-2 ring-emerald-200 ring-offset-2' : ''}`;
      }
      if (isAnswered) {
        return `${DOT_BASE} bg-rose-400 text-white ${isSelected ? 'ring-2 ring-rose-200 ring-offset-2' : ''}`;
      }
      return `${DOT_BASE} border border-dashed border-[#cfdbee] bg-white text-gray-400`;
    }

    if (isSelected) {
      return `${DOT_BASE} bg-[#4378ea] text-white shadow-[0_8px_20px_-8px_rgba(67,120,234,0.9)] ring-2 ring-[#4378ea]/25 ring-offset-2`;
    }
    if (isAnswered) {
      return `${DOT_BASE} bg-[#e8efff] text-[#3159b8] hover:bg-[#dbe7ff]`;
    }
    return `${DOT_BASE} border border-[#e3eaf4] bg-white text-gray-500 hover:border-[#4378ea] hover:text-[#4378ea]`;
  }

  choiceRowClass(choice: QuizChoice): string {
    const question = this.selectedQuestion();
    if (!question) return CHOICE_ROW_BASE;
    const isCorrect = this.answerKeyAvailable() && question.correctChoiceId === choice.id;
    const isSelected = this.answers()[question.id] === choice.id;
    const pointing = this.mode() === 'instructor' || !this.submitted() ? 'cursor-pointer' : '';

    if (this.mode() === 'instructor') {
      return isCorrect
        ? `${CHOICE_ROW_BASE} cursor-pointer border-emerald-300 bg-emerald-50/70 hover:border-emerald-400`
        : `${CHOICE_ROW_BASE} cursor-pointer border-[#e3eaf4] hover:border-[#b9cdf0] hover:bg-[#fbfcff]`;
    }

    if (this.submitted()) {
      if (!this.answerKeyAvailable()) {
        return isSelected
          ? `${CHOICE_ROW_BASE} border-[#4378ea] bg-[#f5f7ff]`
          : `${CHOICE_ROW_BASE} border-[#e9eef6]`;
      }
      if (isCorrect) {
        return `${CHOICE_ROW_BASE} border-emerald-300 bg-emerald-50/70`;
      }
      if (isSelected) {
        return `${CHOICE_ROW_BASE} border-rose-300 bg-rose-50/70`;
      }
      return `${CHOICE_ROW_BASE} border-[#e9eef6] opacity-70`;
    }

    return isSelected
      ? `${CHOICE_ROW_BASE} ${pointing} border-[#4378ea] bg-[#f5f7ff] ring-2 ring-[#4378ea]/15`
      : `${CHOICE_ROW_BASE} ${pointing} border-[#e3eaf4] hover:border-[#b9cdf0] hover:bg-[#fbfcff]`;
  }

  radioClass(choice: QuizChoice): string {
    const question = this.selectedQuestion();
    if (!question) return `${CHOICE_RADIO_BASE} border-[#cbd7e9] bg-white text-transparent`;
    const isCorrect = this.answerKeyAvailable() && question.correctChoiceId === choice.id;
    const isSelected = this.answers()[question.id] === choice.id;

    if (this.mode() === 'instructor') {
      return isCorrect
        ? `${CHOICE_RADIO_BASE} border-emerald-500 bg-emerald-500 text-white`
        : `${CHOICE_RADIO_BASE} border-[#cbd7e9] bg-white text-transparent group-hover:border-[#4378ea]`;
    }

    if (this.submitted()) {
      if (!this.answerKeyAvailable()) {
        return isSelected
          ? `${CHOICE_RADIO_BASE} border-[#4378ea] bg-[#4378ea] text-white`
          : `${CHOICE_RADIO_BASE} border-[#dbe4f1] bg-white text-transparent`;
      }
      if (isCorrect) return `${CHOICE_RADIO_BASE} border-emerald-500 bg-emerald-500 text-white`;
      if (isSelected) return `${CHOICE_RADIO_BASE} border-rose-400 bg-rose-400 text-white`;
      return `${CHOICE_RADIO_BASE} border-[#dbe4f1] bg-white text-transparent`;
    }

    return isSelected
      ? `${CHOICE_RADIO_BASE} border-[#4378ea] bg-[#4378ea] text-white`
      : `${CHOICE_RADIO_BASE} border-[#cbd7e9] bg-white text-transparent group-hover:border-[#4378ea]`;
  }

  letterClass(choice: QuizChoice): string {
    const question = this.selectedQuestion();
    if (!question) return `${CHOICE_LETTER_BASE} bg-[#f2f6fd] text-[#5b6b84]`;
    const isCorrect = this.answerKeyAvailable() && question.correctChoiceId === choice.id;
    const isSelected = this.answers()[question.id] === choice.id;

    if (this.mode() === 'instructor') {
      return isCorrect
        ? `${CHOICE_LETTER_BASE} bg-emerald-500 text-white`
        : `${CHOICE_LETTER_BASE} bg-[#f2f6fd] text-[#5b6b84] group-hover:bg-[#e8efff]`;
    }

    if (this.submitted()) {
      if (!this.answerKeyAvailable()) {
        return isSelected
          ? `${CHOICE_LETTER_BASE} bg-[#4378ea] text-white`
          : `${CHOICE_LETTER_BASE} bg-[#f2f6fd] text-[#5b6b84]`;
      }
      if (isCorrect) return `${CHOICE_LETTER_BASE} bg-emerald-500 text-white`;
      if (isSelected) return `${CHOICE_LETTER_BASE} bg-rose-400 text-white`;
      return `${CHOICE_LETTER_BASE} bg-[#f2f6fd] text-[#5b6b84]`;
    }

    return isSelected
      ? `${CHOICE_LETTER_BASE} bg-[#4378ea] text-white`
      : `${CHOICE_LETTER_BASE} bg-[#f2f6fd] text-[#5b6b84] group-hover:bg-[#e8efff]`;
  }

  private readImage(file: File): void {
    const questionId = this.selectedQuestion()?.id;
    if (!questionId) return;
    this.uploadError.set(null);

    if (!file.type.startsWith('image/')) {
      this.uploadError.set('Please choose an image file (PNG, JPG or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.uploadError.set('That image is too large. The maximum size is 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.quizService.updateImage(
        questionId,
        typeof reader.result === 'string' ? reader.result : null,
      );
      this.imageFailed.set(false);
    };
    reader.onerror = () => {
      this.uploadError.set('We could not read that image. Please try another file.');
    };
    reader.readAsDataURL(file);
  }
}
