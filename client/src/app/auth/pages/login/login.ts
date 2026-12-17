import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService } from '../../services/auth.service';

const PHONE_PATTERN = /^01[0125]\d{8}$/;

@Component({
  imports: [AuthLayout, ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly form = new FormGroup({
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  readonly error = signal<string | null>(null);
  readonly busy = signal(false);

  get phoneError(): string | null {
    const c = this.form.controls.phone;
    if (!c.touched || c.valid) return null;
    return c.hasError('required')
      ? 'Phone number is required.'
      : 'Enter a valid Egyptian phone number.';
  }
  get passwordError(): string | null {
    const c = this.form.controls.password;
    return c.touched && c.invalid ? 'Password is required.' : null;
  }

  async onForgotPassword(): Promise<void> {
    this.error.set(null);
    const phoneControl = this.form.controls.phone;
    phoneControl.markAsTouched();

    if (phoneControl.invalid) {
      this.error.set('Enter your registered phone number first.');
      return;
    }

    await this.router.navigate(['/otp'], {
      queryParams: { phone: phoneControl.value, purpose: 'password-reset' },
    });
  }

  async onSubmit(): Promise<void> {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { phone, password } = this.form.getRawValue();
    this.busy.set(true);
    try {
      await this.auth.login(phone, password);
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      const user = this.auth.user();
      const roleHome = user?.role === 'ADMIN'
        ? '/admin'
        : user?.role === 'TEACHER'
          ? '/instructor-portal'
          : '/';
      const destination = returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
        ? returnUrl
        : roleHome;
      await this.router.navigateByUrl(destination);
    } catch {
      this.error.set('Phone number or password is incorrect.');
    } finally {
      this.busy.set(false);
    }
  }
}
