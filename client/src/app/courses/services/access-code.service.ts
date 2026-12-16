import { Injectable } from '@angular/core';
import { ACCESS_CODES, AccessCode } from '../../data/mock-data';

@Injectable({
  providedIn: 'root',
})
export class AccessCodeService {
  private readonly codes: AccessCode[] = ACCESS_CODES;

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

  private normalize(code: string): string {
    return code.trim().toUpperCase();
  }
}
