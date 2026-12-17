import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ACADEMIC_YEARS } from '../../../shared/config/app-ui.config';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService, SignupData } from '../../services/auth.service';

const PHONE_PATTERN = /^01[0125]\d{8}$/;
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (!password || !confirm) return null;
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  imports: [AuthLayout, ReactiveFormsModule],
  selector: 'app-signup',
  styleUrl: './signup.css',
  templateUrl: './signup.html',
})
export class Signup {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly token = this.route.snapshot.queryParamMap.get('token') ?? this.route.snapshot.queryParamMap.get('invite');
  readonly inviteLoading = signal(false);
  readonly inviteValid = signal(false);
  readonly inviteExpiresAt = signal<string | null>(null);
  readonly success = signal(false);

  readonly form = new FormGroup(
    {
      firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      phone: new FormControl('', { nonNullable: true, validators: [Validators.pattern(PHONE_PATTERN)] }),
      year: new FormControl('', { nonNullable: true }),
      subject: new FormControl('', { nonNullable: true }),
      specialization: new FormControl('', { nonNullable: true }),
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

  readonly error = signal<string | null>(null);
  readonly years = ACADEMIC_YEARS;

  constructor() {
    this.form.controls.firstName.addValidators(Validators.required);
    this.form.controls.lastName.addValidators(Validators.required);
    this.form.controls.phone.addValidators(Validators.required);
    if (!this.token) {
      this.form.controls.year.addValidators(Validators.required);
    } else {
      this.form.controls.subject.addValidators(Validators.required);
      void this.loadInvite();
    }
    this.form.controls.phone.updateValueAndValidity();
  }

  private async loadInvite(): Promise<void> {
    this.inviteLoading.set(true);
    this.error.set(null);
    try {
      const invite = await this.auth.validateTeacherInvite(this.token!);
      this.inviteValid.set(invite.valid);
      this.inviteExpiresAt.set(invite.expiresAt);
      this.form.patchValue({
        firstName: invite.firstName ?? '', lastName: invite.lastName ?? '',
        phone: invite.phone ?? '', subject: invite.subject ?? '',
      });
      this.form.controls.subject.updateValueAndValidity();
      this.form.controls.phone.updateValueAndValidity();
    } catch (error) {
      this.inviteValid.set(false);
      this.error.set(this.errorMessage(error, 'رابط دعوة المعلم غير صالح أو منتهي الصلاحية.'));
    } finally {
      this.inviteLoading.set(false);
    }
  }

  get firstNameError(): string | null {
    return this.requiredError('firstName');
  }
  get lastNameError(): string | null {
    return this.requiredError('lastName');
  }
  get phoneError(): string | null {
    const c = this.form.controls.phone;
    if (!c.touched || c.valid) return null;
    return c.hasError('required')
      ? 'رقم الهاتف مطلوب.'
      : 'أدخل رقم هاتف مصري صحيح.';
  }
  get yearError(): string | null {
    const c = this.form.controls.year;
    return c.touched && c.invalid ? 'يرجى اختيار الصف الدراسي.' : null;
  }
  get passwordError(): string | null {
    const c = this.form.controls.password;
    if (!c.touched || c.valid) return null;
    return c.hasError('required')
      ? 'كلمة المرور مطلوبة.'
      : 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.';
  }
  get confirmPasswordError(): string | null {
    const c = this.form.controls.confirmPassword;
    if (!c.touched) return null;
    if (c.hasError('required')) return 'يرجى تأكيد كلمة المرور.';
    return this.form.hasError('passwordMismatch') ? 'كلمتا المرور غير متطابقتين.' : null;
  }

  async onSubmit(): Promise<void> {
    this.error.set(null);
    if (this.inviteLoading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const values = this.form.getRawValue();
    const { firstName, lastName, phone, year, password } = values;
    if (this.token) {
      if (!this.inviteValid()) {
        this.error.set('رابط الدعوة غير صالح. يرجى طلب رابط جديد من الإدارة.');
        return;
      }
      try {
        await this.auth.sendOtp(phone, 'SIGNUP', this.token);
        await this.router.navigate(['/otp'], {
          queryParams: { phone, purpose: 'signup', inviteToken: this.token },
          state: {
            teacherSignupData: {
              firstName, lastName, phone,
              password, subject: values.subject,
              specialization: values.specialization.trim() || undefined,
              bio: values.bio.trim() || undefined,
            },
          },
        });
      } catch (error) {
        this.error.set(this.errorMessage(error, 'تعذر إرسال رمز التحقق. يرجى المحاولة مرة أخرى.'));
      }
      return;
    }
    try {
      await this.auth.sendOtp(phone, 'SIGNUP');
      const signupData: SignupData = { firstName, lastName, phone, year, password };
      await this.router.navigate(['/otp'], {
        queryParams: { phone, purpose: 'signup' },
        state: { signupData },
      });
    } catch (error) {
      this.error.set(
        this.errorMessage(error, 'تعذر إرسال رمز التحقق. يرجى المحاولة مرة أخرى.'),
      );
    }
  }

  private requiredError(name: 'firstName' | 'lastName'): string | null {
    const c = this.form.controls[name];
    return c.touched && c.invalid ? 'هذا الحقل مطلوب.' : null;
  }
  private errorMessage(error: unknown, fallback: string): string {
    const e = error as { error?: { detail?: string; message?: string } };
    return e.error?.detail ?? e.error?.message ?? fallback;
  }
}
