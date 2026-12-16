import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiSubject } from '../../../courses/models/course-api.model';
import { DISPLAY_TO_SUBJECT, SUBJECT_OPTIONS } from '../../../courses/services/course-api.adapter';
import { INSTRUCTOR_DETAILS } from '../../../shared/constants/catalog.constants';
import type { InstructorDetailGroup } from '../../../instructors/models/instructor.model';
import { InstructorPortalService } from '../../services/instructor-portal.service';
import { TeacherApiService } from '../../services/teacher-api.service';

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './instructor-settings-page.html',
})
export class InstructorSettingsPage {
  private readonly portalService = inject(InstructorPortalService);
  private readonly teacherApi = inject(TeacherApiService);

  readonly detailOptions = INSTRUCTOR_DETAILS;
  readonly subjectOptions = SUBJECT_OPTIONS;
  readonly statusMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly profileForm = new FormGroup({
    name: new FormControl(this.portalService.instructor().name, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    image: new FormControl(this.portalService.instructor().image, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    bio: new FormControl(this.portalService.instructor().bio, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    phone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    subject: new FormControl<ApiSubject>('MATHEMATICS', { nonNullable: true }),
    password: new FormControl('', { nonNullable: true }),
  });

  readonly selectedDetails = signal<Record<string, string[]>>(
    Object.fromEntries(
      this.detailOptions.map(({ title }) => [
        title,
        this.portalService.instructorDetails().find((group) => group.title === title)?.badges ?? [],
      ]),
    ),
  );

  constructor() {
    void this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    try {
      const profile = await this.teacherApi.getMyProfile();
      this.profileForm.patchValue({
        name: `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || this.profileForm.controls.name.value,
        image: profile.image?.trim() || this.profileForm.controls.image.value,
        bio: profile.bio ?? this.profileForm.controls.bio.value,
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        subject: profile.subject ?? 'MATHEMATICS',
      });
    } catch {
      // Keep the current profile values when the endpoint is unavailable.
    }
  }

  subjectValue(label: string): ApiSubject {
    return DISPLAY_TO_SUBJECT[label] ?? 'MATHEMATICS';
  }

  isSelected(title: string, option: string): boolean {
    return (this.selectedDetails()[title] ?? []).includes(option);
  }

  toggleDetail(title: string, option: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedDetails.update((details) => {
      const selected = details[title] ?? [];
      return {
        ...details,
        [title]: checked ? [...selected, option] : selected.filter((item) => item !== option),
      };
    });
  }

  async saveProfile(): Promise<void> {
    this.statusMessage.set(null);
    this.saveError.set(null);

    for (const control of [
      this.profileForm.controls.name,
      this.profileForm.controls.image,
      this.profileForm.controls.bio,
    ]) {
      if (!control.value.trim()) control.setErrors({ required: true });
    }

    const values = this.profileForm.getRawValue();
    const phone = values.phone.trim();
    if (phone && !/^01[0125]\d{8}$/.test(phone)) {
      this.saveError.set('Enter a valid 11-digit Egyptian mobile number (e.g. 01012345678).');
      return;
    }
    const password = values.password.trim();
    if (password && password.length < 8) {
      this.saveError.set('Password must be at least 8 characters.');
      return;
    }

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.saveError.set('Please complete all required profile fields.');
      return;
    }

    const details: InstructorDetailGroup[] = this.detailOptions.map(({ title }) => ({
      title,
      badges: [...(this.selectedDetails()[title] ?? [])],
    }));

    const nameParts = values.name.trim().split(/\s+/);
    const firstName = nameParts[0] ?? '';
    const lastName = nameParts.slice(1).join(' ');
    const payload = {
      firstName,
      ...(lastName ? { lastName } : {}),
      ...(phone ? { phone } : {}),
      ...(values.email.trim() ? { email: values.email.trim() } : {}),
      ...(password ? { password } : {}),
      subject: values.subject,
      bio: values.bio.trim(),
      image: values.image.trim(),
    };

    // Reflect the edit locally right away; the PATCH stays in sync with the server.
    this.portalService.updateInstructorProfile(
      {
        name: values.name.trim(),
        image: values.image.trim(),
        bio: values.bio.trim(),
      },
      details,
    );
    this.saving.set(true);
    try {
      await this.portalService.saveInstructorProfile(payload);
      this.profileForm.controls.password.reset('');
      this.statusMessage.set('Your profile has been updated.');
    } catch (error) {
      const payloadError =
        typeof error === 'object' && error !== null
          ? (error as { error?: unknown }).error
          : null;
      const message =
        typeof payloadError === 'string'
          ? payloadError
          : payloadError && typeof payloadError === 'object'
            ? String(
                (payloadError as Record<string, unknown>)['message'] ??
                  (payloadError as Record<string, unknown>)['detail'] ??
                  '',
              )
            : '';
      this.saveError.set(message.trim() || 'Could not update your profile. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }
}
