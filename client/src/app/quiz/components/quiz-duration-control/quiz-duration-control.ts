import { Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroClockMicro } from '@ng-icons/heroicons/micro';

const TIMER_CIRCUMFERENCE = 276.5;

@Component({
  selector: 'app-quiz-duration-control',
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroClockMicro })],
  templateUrl: './quiz-duration-control.html',
})
export class QuizDurationControl {
  readonly minutes = input.required<number>();
  readonly min = input(1);
  readonly max = input(240);
  readonly minutesChange = output<number>();

  readonly circumference = TIMER_CIRCUMFERENCE;
  readonly timeLabel = computed(() => {
    const safe = Math.max(0, Math.floor(this.minutes() * 60));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;
    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
  });

  update(value: string | number): void {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    this.minutesChange.emit(Math.min(this.max(), Math.max(this.min(), Math.round(parsed))));
  }
}
