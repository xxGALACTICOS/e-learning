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
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService } from '../../services/auth.service';

const PHONE_PATTERN = /^01[0125]\d{8}$/;

const YEARS = [
  '1st Prep',
  '2nd Prep',
  '3rd Prep',
  '1st Secondary',
  '2nd Secondary',
  '3rd Secondary',
];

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
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = new FormGroup(
    {
      firstName: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      lastName: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
      }),
      year: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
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
  readonly years = YEARS;

  get firstNameError(): string | null {
    return this.requiredError('firstName');
  }

  get lastNameError(): string | null {
    return this.requiredError('lastName');
  }

  get phoneError(): string | null {
    const control = this.form.controls.phone;

    if (!control.touched || control.valid) return null;

    return control.hasError('required')
      ? 'Phone number is required.'
      : 'Enter a valid Egyptian phone number.';
  }

  get yearError(): string | null {
    const control = this.form.controls.year;

    if (!control.touched || control.valid) return null;

    return 'Select your year.';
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
    this.error.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { firstName, lastName, phone, year, password } = this.form.getRawValue();

    if (!this.auth.signup({ firstName, lastName, phone, year, password })) {
      this.error.set('An account with this phone number already exists.');
      return;
    }

    await this.router.navigateByUrl('/');
  }

  private requiredError(name: 'firstName' | 'lastName'): string | null {
    const control = this.form.controls[name];

    return control.touched && control.invalid ? 'This field is required.' : null;
  }
}
