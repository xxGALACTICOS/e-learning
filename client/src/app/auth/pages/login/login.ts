import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService } from '../../services/auth.service';

const PHONE_PATTERN = /^01[0125]\d{8}$/;

@Component({
  imports: [AuthLayout, ReactiveFormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = new FormGroup({
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly error = signal<string | null>(null);

  get phoneError(): string | null {
    const control = this.form.controls.phone;

    if (!control.touched || control.valid) return null;

    return control.hasError('required')
      ? 'Phone number is required.'
      : 'Enter a valid Egyptian phone number.';
  }

  get passwordError(): string | null {
    const control = this.form.controls.password;

    if (!control.touched || control.valid) return null;

    return 'Password is required.';
  }

  async onSubmit(): Promise<void> {
    this.error.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { phone, password } = this.form.getRawValue();

    if (!this.auth.login(phone, password)) {
      this.error.set('Phone number or password is incorrect.');
      return;
    }

    await this.router.navigateByUrl('/');
  }
}
