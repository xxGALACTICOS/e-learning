import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { ApiSubject } from '../../../courses/models/course-api.model';
import { TeacherApiService } from '../../../instructor-portal/services/teacher-api.service';
import { isValidInviteToken } from '../../../shared/invite-token';

const PHONE_PATTERN = /^01[0125]\d{8}$/;

const SUBJECT_OPTIONS: { value: ApiSubject; label: string }[] = [
  { value: 'MATHEMATICS', label: 'Mathematics' },
  { value: 'ARABIC', label: 'Arabic' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'SCIENCE', label: 'Science' },
  { value: 'SOCIAL_STUDIES', label: 'Social Studies' },
];

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (!password || !confirm) return null;
  return password === confirm ? null : { passwordMismatch: true };
}

function inviteErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const payload = (error as { error?: unknown }).error;
    if (typeof payload === 'string' && payload.trim()) return payload.trim();
    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>;
      for (const key of ['message', 'detail', 'error']) {
        const value = record[key];
        if (typeof value === 'string' && value.trim()) return value.trim();
      }
    }
    const status = (error as { status?: number }).status;
    if (status === 404) return 'This invitation link is invalid. Ask an admin to generate a new link.';
    if (status === 409) return 'This invitation has already been used or the phone/email is already registered.';
    if (status === 410) return 'This invitation link has expired. Ask an admin to generate a new link.';
    if (status === 400) return 'Please check your details and try again.';
    if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
}

@Component({
  selector: 'app-instructor-signup',
  imports: [AuthLayout, ReactiveFormsModule, RouterLink],
  templateUrl: './instructor-signup.html',
})
export class InstructorSignup implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly teacherApi = inject(TeacherApiService);

  readonly token = this.route.snapshot.paramMap.get('token') ?? '';
  readonly linkValid = isValidInviteToken(this.token);
  readonly subjectOptions = SUBJECT_OPTIONS;
  readonly loading = signal(this.linkValid);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly inviteError = signal<string | null>(null);
  readonly submitted = signal<{ message: string } | null>(null);

  readonly form = new FormGroup(
    {
      firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
      }),
      subject: new FormControl('' as ApiSubject | '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      bio: new FormControl('', { nonNullable: true }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: [passwordsMatch] },
  );

  ngOnInit(): void {
    void this.loadInvite();
  }

  private async loadInvite(): Promise<void> {
    if (!this.linkValid) {
      this.loading.set(false);
      this.inviteError.set('This invitation link is invalid.');
      return;
    }
    try {
      const invite = await this.teacherApi.getInvite(this.token);
      if (!invite.valid) {
        this.inviteError.set('This invitation link is no longer valid.');
        return;
      }
      this.form.patchValue({
        firstName: invite.firstName ?? '',
        lastName: invite.lastName ?? '',
        phone: invite.phone ?? '',
        email: invite.email ?? '',
        subject: invite.subject ?? '',
      });
    } catch (error) {
      this.inviteError.set(
        inviteErrorMessage(error, 'Could not validate this invitation link.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  get firstNameError(): string | null {
    const control = this.form.controls.firstName;
    return control.touched && control.invalid ? 'This field is required.' : null;
  }

  get lastNameError(): string | null {
    const control = this.form.controls.lastName;
    return control.touched && control.invalid ? 'This field is required.' : null;
  }

  get emailError(): string | null {
    const control = this.form.controls.email;
    if (!control.touched || control.valid) return null;
    return control.hasError('required') ? 'Email is required.' : 'Enter a valid email address.';
  }

  get phoneError(): string | null {
    const control = this.form.controls.phone;
    if (!control.touched || control.valid) return null;
    return control.hasError('required')
      ? 'Phone number is required.'
      : 'Enter a valid Egyptian phone number.';
  }

  get subjectError(): string | null {
    const control = this.form.controls.subject;
    return control.touched && control.invalid ? 'Select your subject.' : null;
  }

  get passwordError(): string | null {
    const control = this.form.controls.password;
    if (!control.touched || control.valid) return null;
    return control.hasError('required')
      ? 'Password is required.'
      : 'Password must be at least 8 characters.';
  }

  get confirmPasswordError(): string | null {
    const control = this.form.controls.confirmPassword;
    if (!control.touched) return null;
    if (control.hasError('required')) return 'Confirm your password.';
    return this.form.hasError('passwordMismatch') ? 'Passwords do not match.' : null;
  }

  async onSubmit(): Promise<void> {
    if (!this.linkValid || this.loading() || this.inviteError() || this.submitting()) return;
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { firstName, lastName, email, phone, subject, bio, password } =
      this.form.getRawValue();
    if (!subject) {
      this.form.controls.subject.markAsTouched();
      return;
    }
    const subjectLabel =
      SUBJECT_OPTIONS.find((option) => option.value === subject)?.label ?? subject;

    this.submitting.set(true);
    try {
      await this.teacherApi.completeInvite(this.token, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        subject,
        specialization: subjectLabel,
        bio: bio.trim() || undefined,
      });
      this.submitted.set({
        message: 'Your instructor account has been created and approved. You can log in now.',
      });
    } catch (error) {
      this.error.set(
        inviteErrorMessage(error, 'Could not complete your registration. Please try again.'),
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
