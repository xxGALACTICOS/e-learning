import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthLayout } from '../../components/auth-layout/auth-layout';
import { AuthService, SignupData } from '../../services/auth.service';

const OTP_DIGIT_PATTERN = /^[0-9]$/;
const OTP_LENGTH = 6;

@Component({
  imports: [AuthLayout, ReactiveFormsModule],
  selector: 'app-otp',
  styleUrl: './otp.css',
  templateUrl: './otp.html',
})
export class Otp {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly phone = this.route.snapshot.queryParamMap.get('phone') ?? '';
  readonly inviteToken = this.route.snapshot.queryParamMap.get('inviteToken');
  readonly purpose =
    this.route.snapshot.queryParamMap.get('purpose') === 'signup' ? 'SIGNUP' : 'PASSWORD_RESET';
  readonly signupData = (
    this.router.getCurrentNavigation()?.extras.state?.['signupData'] ??
    history.state?.['signupData']
  ) as SignupData | undefined;
  readonly isSignup = this.purpose === 'SIGNUP';
  readonly teacherSignupData = (
    this.router.getCurrentNavigation()?.extras.state?.['teacherSignupData'] ??
    history.state?.['teacherSignupData']
  ) as { firstName: string; lastName: string; phone: string; password: string; subject: string; specialization?: string; bio?: string } | undefined;
  readonly error = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly busy = signal(false);

  readonly form = new FormGroup({
    digit1: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
    digit2: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
    digit3: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
    digit4: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
    digit5: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
    digit6: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(OTP_DIGIT_PATTERN)],
    }),
  });

  constructor() {
    if (!this.phone) {
      this.error.set('Phone number is missing. Please start again.');
    } else if (!this.isSignup) {
      void this.sendInitialCode();
    } else if (this.inviteToken && !this.teacherSignupData) {
      this.error.set('Your teacher registration details are no longer available. Please reopen the invitation link.');
    } else if (!this.inviteToken && !this.signupData) {
      this.error.set(
        'Your sign-up details are no longer available. Please return to sign up and try again.',
      );
    }
  }

  private async sendInitialCode(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const response = await this.auth.sendOtp(this.phone, 'PASSWORD_RESET');
      this.successMessage.set(response.message || 'Verification code has been sent successfully.');
    } catch (error) {
      this.error.set(this.errorMessage(error, 'Could not send the verification code.'));
    } finally {
      this.busy.set(false);
    }
  }

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH - index);
    const controls = Object.values(this.form.controls);
    const inputs = this.getInputs(input);

    if (digits.length > 1) {
      digits.split('').forEach((digit, offset) => {
        controls[index + offset]?.setValue(digit);
        if (inputs[index + offset]) inputs[index + offset].value = digit;
      });
      const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1);
      inputs[nextIndex]?.focus();
    } else {
      const digit = digits.slice(-1);
      input.value = digit;
      controls[index].setValue(digit);
      if (digit && index < OTP_LENGTH - 1) inputs[index + 1]?.focus();
    }

    this.error.set(null);
    this.successMessage.set(null);
  }

  onBackspace(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input.value && index > 0) {
      const previous = this.getInputs(input)[index - 1];
      previous?.focus();
      previous?.select();
    }
  }

  onPaste(event: ClipboardEvent, index: number): void {
    event.preventDefault();
    const code = (event.clipboardData?.getData('text') ?? '')
      .replace(/[^0-9]/g, '')
      .slice(0, OTP_LENGTH - index);
    const controls = Object.values(this.form.controls);
    const inputs = this.getInputs(event.target as HTMLInputElement);

    code.split('').forEach((digit, offset) => {
      controls[index + offset]?.setValue(digit);
      if (inputs[index + offset]) inputs[index + offset].value = digit;
    });

    this.error.set(null);
    this.successMessage.set(null);
    inputs[Math.min(index + code.length, OTP_LENGTH - 1)]?.focus();
  }

  async onSubmit(): Promise<void> {
    this.error.set(null);
    if (this.busy()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please enter all 6 digits of the verification code.');
      return;
    }
    if (!this.phone) {
      this.error.set('Phone number is missing. Please start again.');
      return;
    }
    if (this.isSignup && !this.inviteToken && !this.signupData) {
      this.error.set(
        'Your sign-up details are no longer available. Please return to sign up and try again.',
      );
      return;
    }

    this.busy.set(true);
    try {
      const code = Object.values(this.form.getRawValue()).join('');
      const result = await this.auth.verifyOtp(this.phone, code, this.purpose, this.inviteToken ?? undefined);
      if (this.isSignup && this.inviteToken && this.teacherSignupData) {
        await this.auth.completeTeacherInvite(this.inviteToken, { ...this.teacherSignupData, verificationToken: result.verificationToken });
        await this.router.navigate(['/login'], { queryParams: { registered: 'teacher' } });
      } else if (this.isSignup && this.signupData) {
        await this.auth.signup(this.signupData, result.verificationToken);
        await this.router.navigateByUrl('/');
      } else {
        await this.router.navigate(['/reset-password'], {
          queryParams: { phone: this.phone },
          state: { verificationToken: result.verificationToken },
        });
      }
    } catch (error) {
      this.error.set(this.errorMessage(error, 'Verification failed. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  async resendCode(): Promise<void> {
    this.error.set(null);
    this.successMessage.set(null);
    if (this.busy()) return;
    if (!this.phone) {
      this.error.set('Phone number is missing.');
      return;
    }

    this.busy.set(true);
    try {
      const response = await this.auth.sendOtp(this.phone, this.purpose, this.inviteToken ?? undefined);
      this.form.reset();
      this.successMessage.set(response.message || 'Verification code has been sent successfully.');
      this.getInputs().forEach((input) => (input.value = ''));
      this.getInputs()[0]?.focus();
    } catch (error) {
      this.error.set(this.errorMessage(error, 'Could not resend the code. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  private getInputs(input?: HTMLInputElement): HTMLInputElement[] {
    const container = input?.parentElement ?? document;
    return Array.from(container.querySelectorAll<HTMLInputElement>('.otp-digit'));
  }

  private errorMessage(error: unknown, fallback: string): string {
    const e = error as {
      error?: {
        detail?: string;
        message?: string;
        title?: string;
        errors?: Record<string, string>;
      };
    };
    const validationMessage = e.error?.errors ? Object.values(e.error.errors)[0] : null;
    return validationMessage ?? e.error?.detail ?? e.error?.message ?? e.error?.title ?? fallback;
  }
}
