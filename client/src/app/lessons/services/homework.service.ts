import { Injectable, signal } from '@angular/core';
import { MOCK_HOMEWORK_SUBMISSIONS } from '../../data/mock-data';
import { HomeworkSubmission, HomeworkUploadInput } from '../models/homework.model';

function formatTimestamp(date = new Date()): string {
  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return `${day} · ${time}`;
}

function submissionId(): string {
  return `hw-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

@Injectable({
  providedIn: 'root',
})
export class HomeworkService {
  private readonly submissionsState = signal<HomeworkSubmission[]>(
    structuredClone(MOCK_HOMEWORK_SUBMISSIONS),
  );

  readonly submissions = this.submissionsState.asReadonly();

  findForStudent(lessonId: string, studentName: string): HomeworkSubmission | undefined {
    return this.submissionsState().find(
      (item) => item.lessonId === lessonId && item.studentName === studentName,
    );
  }

  upload(input: HomeworkUploadInput): HomeworkSubmission {
    const existing = this.findForStudent(input.lessonId, input.studentName);
    const submission: HomeworkSubmission = {
      ...input,
      id: existing?.id ?? submissionId(),
      submittedAt: formatTimestamp(),
      status: 'Pending',
      score: null,
      feedback: '',
    };

    this.submissionsState.update((list) =>
      existing
        ? list.map((item) => (item.id === existing.id ? submission : item))
        : [submission, ...list],
    );

    return submission;
  }

  remove(submissionId: string): boolean {
    const exists = this.submissionsState().some((item) => item.id === submissionId);
    if (!exists) return false;

    this.submissionsState.update((list) => list.filter((item) => item.id !== submissionId));
    return true;
  }

  grade(submissionId: string, score: number, feedback: string): boolean {
    const target = this.submissionsState().find((item) => item.id === submissionId);
    if (!target) return false;

    const bounded = Math.min(target.maxScore, Math.max(0, Math.round(score)));

    this.submissionsState.update((list) =>
      list.map((item) =>
        item.id === submissionId
          ? { ...item, score: bounded, feedback: feedback.trim(), status: 'Graded' }
          : item,
      ),
    );

    return true;
  }
}
