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
  @Input() lectureTitle = '';

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly unlocked = new EventEmitter<void>();

  private readonly accessCodes = inject(AccessCodeService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');

  readonly code = signal('');
  readonly error = signal<string | null>(null);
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

  submit(): void {
    const value = this.code().trim();

    if (!value) {
      this.error.set('Enter the access code to continue.');
      return;
    }

    if (!this.accessCodes.isValid(value, this.courseId)) {
      this.error.set(
        this.accessCodes.isKnown(value)
          ? 'This code belongs to a different course.'
          : "This code isn't valid. Check the code and try again.",
      );
      return;
    }

    this.error.set(null);
    this.unlocked.emit();
  }

  close(): void {
    this.closed.emit();
  }
}
