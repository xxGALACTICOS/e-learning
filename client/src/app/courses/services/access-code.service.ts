import { Injectable, inject } from '@angular/core';
import { ApiEnrollment } from '../../profile/models/student-api.model';
import { StudentApiService } from '../../profile/services/student-api.service';

@Injectable({
  providedIn: 'root',
})
export class AccessCodeService {
  private readonly studentApi = inject(StudentApiService);

  async redeem(code: string, courseId: string): Promise<ApiEnrollment> {
    return this.studentApi.redeemAccessCode(courseId, code.trim().toUpperCase());
  }
}
