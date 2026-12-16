import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { ACADEMIC_YEARS } from '../../../shared/constants/catalog.constants';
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
  private readonly auth = inject(AuthService);

  readonly form = new FormGroup(
    {
      firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
      }),
      year: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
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
      ? 'Phone number is required.'
      : 'Enter a valid Egyptian phone number.';
  }
  get yearError(): string | null {
    const c = this.form.controls.year;
    return c.touched && c.invalid ? 'Select your year.' : null;
  }
  get passwordError(): string | null {
    const c = this.form.controls.password;
    if (!c.touched || c.valid) return null;
    return c.hasError('required')
      ? 'Password is required.'
      : 'Password must be at least 8 characters.';
  }
  get confirmPasswordError(): string | null {
    const c = this.form.controls.confirmPassword;
    if (!c.touched) return null;
    if (c.hasError('required')) return 'Confirm your password.';
    return this.form.hasError('passwordMismatch') ? 'Passwords do not match.' : null;
  }

  async onSubmit(): Promise<void> {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { firstName, lastName, phone, year, password } = this.form.getRawValue();
    try {
      await this.auth.sendOtp(phone, 'SIGNUP');
      const signupData: SignupData = { firstName, lastName, phone, year, password };
      await this.router.navigate(['/otp'], {
        queryParams: { phone, purpose: 'signup' },
        state: { signupData },
      });
    } catch (error) {
      this.error.set(
        this.errorMessage(error, 'Could not send the verification code. Please try again.'),
      );
    }
  }

  private requiredError(name: 'firstName' | 'lastName'): string | null {
    const c = this.form.controls[name];
    return c.touched && c.invalid ? 'This field is required.' : null;
  }
  private errorMessage(error: unknown, fallback: string): string {
    const e = error as { error?: { detail?: string; message?: string } };
    return e.error?.detail ?? e.error?.message ?? fallback;
  }
}
