import { Injectable, signal } from '@angular/core';
import { ACCESS_CODES, AccessCode } from '../../data/mock-data';

@Injectable({
  providedIn: 'root',
})
export class AccessCodeService {
  private readonly codes: AccessCode[] = ACCESS_CODES;
  private readonly unlockedLectureIds = signal<ReadonlySet<string>>(new Set());

  isValid(code: string, courseId: string): boolean {
    const normalized = this.normalize(code);

    return this.codes.some((entry) => entry.code === normalized && entry.courseId === courseId);
  }

  demoCodeFor(courseId: string): string | null {
    return this.codes.find((entry) => entry.courseId === courseId)?.code ?? null;
  }

  isKnown(code: string): boolean {
    const normalized = this.normalize(code);

    return this.codes.some((entry) => entry.code === normalized);
  }

  isUnlocked(lectureId: string): boolean {
    return this.unlockedLectureIds().has(lectureId);
  }

  unlock(lectureId: string): void {
    this.unlockedLectureIds.update((ids) => new Set(ids).add(lectureId));
  }

  private normalize(code: string): string {
    return code.trim().toUpperCase();
  }
}
