import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import {
  InstructorDetailGroup,
  TEACHING_DETAIL_OPTIONS,
} from '../../../instructors/models/instructor.model';
import { ApiTeacherProfile } from '../../../instructors/teacher-api.service';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './instructor-settings-page.html',
})
export class InstructorSettingsPage implements OnInit {
  private readonly portalService = inject(InstructorPortalService);
  private readonly auth = inject(AuthService);

  readonly detailOptions = TEACHING_DETAIL_OPTIONS;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploadingAvatar = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);
  readonly teacherId = signal<number | null>(null);
  readonly isAdminWithoutTeacherProfile = signal(false);

  readonly profileForm = new FormGroup({
    name: new FormControl(this.portalService.instructor().name, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    specialization: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(120)],
    }),
    image: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    bio: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
  });

  readonly selectedDetails = signal<Record<string, string[]>>(this.emptyDetailMap());

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    if (this.auth.user()?.role === 'ADMIN') {
      this.loading.set(false);
      this.isAdminWithoutTeacherProfile.set(true);
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);
    this.portalService.loadMyProfile().subscribe({
      next: (profile) => {
        this.applyProfile(profile);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
        this.loadError.set(
          httpErr?.error?.detail ?? httpErr?.error?.message ?? 'تعذر تحميل ملفك الشخصي.',
        );
      },
    });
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

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file || this.uploadingAvatar()) return;
    if (input) input.value = '';

    this.uploadingAvatar.set(true);
    this.saveError.set(null);
    this.statusMessage.set(null);

    this.portalService.uploadMyAvatar(file).subscribe({
      next: (profile) => {
        this.applyProfile(profile);
        this.uploadingAvatar.set(false);
        this.statusMessage.set('تم رفع وحفظ الصورة الشخصية بنجاح.');
      },
      error: (err: unknown) => {
        this.uploadingAvatar.set(false);
        const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
        this.saveError.set(
          httpErr?.error?.detail ?? httpErr?.error?.message ?? 'تعذر رفع الصورة الشخصية.',
        );
      },
    });
  }

  saveProfile(): void {
    if (this.saving()) return;

    const bioTrimmed = this.profileForm.controls.bio.value.trim();
    if (!bioTrimmed) {
      this.profileForm.controls.bio.setErrors({ required: true });
    }

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const values = this.profileForm.getRawValue();
    const teachingDetails: InstructorDetailGroup[] = this.detailOptions
      .map(({ title }) => ({
        title,
        badges: [...(this.selectedDetails()[title] ?? [])],
      }))
      .filter((group) => group.badges.length > 0);

    this.saving.set(true);
    this.saveError.set(null);
    this.statusMessage.set(null);

    this.portalService
      .saveMyProfile({
        specialization: values.specialization.trim(),
        bio: bioTrimmed,
        profileImageUrl: values.image.trim(),
        teachingDetails,
      })
      .subscribe({
        next: (profile) => {
          this.applyProfile(profile);
          this.saving.set(false);
          this.statusMessage.set('تم حفظ ملفك الشخصي بنجاح.');
        },
        error: (err: unknown) => {
          this.saving.set(false);
          const httpErr = err as HttpErrorResponse & { error?: { detail?: string; message?: string } };
          this.saveError.set(
            httpErr?.error?.detail ?? httpErr?.error?.message ?? 'تعذر حفظ ملفك الشخصي.',
          );
        },
      });
  }

  detailTitleLabel(title: string): string {
    const map: Record<string, string> = {
      'Academic Systems': 'الأنظمة التعليمية',
      'Teaching Languages': 'لغات التدريس',
      'Academic Years': 'الصفوف الدراسية',
    };
    return map[title] ?? title;
  }

  detailOptionLabel(option: string): string {
    const map: Record<string, string> = {
      'Egyptian Baccalaureate': 'الثانوية العامة المصرية',
      IGCSE: 'IGCSE',
      'American Diploma': 'الدبلومة الأمريكية',
      Arabic: 'العربية',
      English: 'الإنجليزية',
      French: 'الفرنسية',
      '1st Prep': 'الأول الإعدادي',
      '2nd Prep': 'الثاني الإعدادي',
      '3rd Prep': 'الثالث الإعدادي',
      '1st Secondary': 'الأول الثانوي',
      '2nd Secondary': 'الثاني الثانوي',
      '3rd Secondary': 'الثالث الثانوي',
    };
    return map[option] ?? option;
  }

  private applyProfile(profile: ApiTeacherProfile): void {
    this.teacherId.set(profile.id);
    const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'معلم';
    this.profileForm.patchValue({
      name: fullName,
      specialization: profile.specialization ?? '',
      image: profile.profileImageUrl ?? '',
      bio: profile.bio ?? '',
    });

    const nextDetails = this.emptyDetailMap();
    for (const group of profile.teachingDetails ?? []) {
      if (group.title in nextDetails) {
        nextDetails[group.title] = [...group.badges];
      }
    }
    this.selectedDetails.set(nextDetails);
  }

  private emptyDetailMap(): Record<string, string[]> {
    return Object.fromEntries(this.detailOptions.map(({ title }) => [title, []]));
  }
}
