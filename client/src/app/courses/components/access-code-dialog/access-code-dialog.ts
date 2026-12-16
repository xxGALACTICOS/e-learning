import {
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroExclamationCircleMicro,
  heroKeyMicro,
  heroXMarkMicro,
} from '@ng-icons/heroicons/micro';
import { AccessCodeService } from '../../services/access-code.service';

@Component({
  selector: 'app-access-code-dialog',
  imports: [NgIcon],
  viewProviders: [
    provideIcons({
      heroExclamationCircleMicro,
      heroKeyMicro,
      heroXMarkMicro,
    }),
  ],
  host: {
    '(document:keydown.escape)': 'close()',
  },
  templateUrl: './access-code-dialog.html',
})
export class AccessCodeDialog {
  @Input({ required: true }) courseId!: string;
  @Input() courseTitle = '';

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly unlocked = new EventEmitter<void>();

  private readonly accessCodes = inject(AccessCodeService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');

  readonly code = signal('');
  readonly error = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly demoCode = computed(() => this.accessCodes.demoCodeFor(this.courseId));

  constructor() {
    const body = this.document.body;
    const previousOverflow = body.style.overflow;

    body.style.overflow = 'hidden';
    this.destroyRef.onDestroy(() => {
      body.style.overflow = previousOverflow;
    });

    afterNextRender(() => this.codeInput()?.nativeElement.focus());
  }

  onCodeInput(event: Event): void {
    this.code.set((event.target as HTMLInputElement).value);
    this.error.set(null);
  }

  useDemoCode(): void {
    const demo = this.demoCode();

    if (!demo) return;

    this.code.set(demo);
    this.error.set(null);
    this.codeInput()?.nativeElement.focus();
  }

  async submit(): Promise<void> {
    const value = this.code().trim();

    if (!value) {
      this.error.set('Enter the access code to continue.');
      return;
    }

    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.accessCodes.redeem(value, this.courseId);
      this.unlocked.emit();
    } catch (error) {
      this.error.set(this.redeemErrorMessage(error));
    } finally {
      this.submitting.set(false);
    }
  }

  private redeemErrorMessage(error: unknown): string {
    const payload =
      typeof error === 'object' && error !== null
        ? (error as { error?: unknown }).error
        : null;
    if (typeof payload === 'string' && payload.trim()) return payload;
    if (payload && typeof payload === 'object') {
      const message = (payload as Record<string, unknown>)['message'];
      if (typeof message === 'string' && message.trim()) return message;
    }
    const status =
      typeof error === 'object' && error !== null
        ? (error as { status?: number }).status
        : undefined;
    if (status === 400 || status === 404 || status === 409) {
      return "This code isn't valid for this course or has already been used.";
    }
    if (status === 0) {
      return 'Could not reach the server. Check your connection and try again.';
    }
    return 'This code could not be redeemed. Check the code and try again.';
  }

  close(): void {
    this.closed.emit();
  }
}
