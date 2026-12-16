import { Injectable, inject } from '@angular/core';
import { ACCESS_CODES, AccessCode } from '../../data/mock-data';
import { ApiEnrollment } from '../../profile/models/student-api.model';
import { StudentApiService } from '../../profile/services/student-api.service';

@Injectable({
  providedIn: 'root',
})
export class AccessCodeService {
  private readonly studentApi = inject(StudentApiService);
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

  async redeem(code: string, courseId: string): Promise<ApiEnrollment> {
    return this.studentApi.redeemAccessCode(courseId, code);
  }

  private normalize(code: string): string {
    return code.trim().toUpperCase();
  }
}
