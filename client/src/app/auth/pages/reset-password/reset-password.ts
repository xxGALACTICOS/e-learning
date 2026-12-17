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
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService } from '../../services/auth.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;
  if (!password || !confirmPassword) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  imports: [AuthLayout, ReactiveFormsModule],
  selector: 'app-reset-password',
  styleUrl: './reset-password.css',
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly phone = this.route.snapshot.queryParamMap.get('phone') ?? '';
  private readonly verificationToken = String(
    this.router.getCurrentNavigation()?.extras.state?.['verificationToken'] ??
      history.state?.['verificationToken'] ??
      '',
  );

  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly success = signal(false);
  readonly error = signal<string | null>(null);
  readonly busy = signal(false);
  readonly form = new FormGroup(
    {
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

  get passwordError(): string | null {
    const c = this.form.controls.password;
    if (!c.touched || c.valid) return null;
    return c.hasError('required')
      ? 'كلمة المرور الجديدة مطلوبة.'
      : 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.';
  }
  get confirmPasswordError(): string | null {
    const c = this.form.controls.confirmPassword;
    if (!c.touched) return null;
    if (c.hasError('required')) return 'يرجى تأكيد كلمة المرور الجديدة.';
    return this.form.hasError('passwordMismatch') ? 'كلمتا المرور غير متطابقتين.' : null;
  }

  async onSubmit(): Promise<void> {
    this.success.set(false);
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.phone || !this.verificationToken) {
      this.error.set('لم يتم التحقق من رقم الهاتف. يرجى طلب رمز جديد.');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.resetPassword(
        this.phone,
        this.form.controls.password.value,
        this.verificationToken,
      );
      this.success.set(true);
      setTimeout(() => void this.router.navigateByUrl('/login'), 1200);
    } catch (error) {
      const e = error as { error?: { detail?: string; message?: string } };
      this.error.set(e.error?.detail ?? e.error?.message ?? 'تعذر إعادة تعيين كلمة المرور.');
    } finally {
      this.busy.set(false);
    }
  }
}
