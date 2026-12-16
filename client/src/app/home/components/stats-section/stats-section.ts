import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HOME_STATS } from '../../../shared/constants/catalog.constants';

@Component({
  imports: [],
  selector: 'app-stats-section',
  templateUrl: './stats-section.html',
})
export class StatsSection {
  readonly stats = HOME_STATS;

  private readonly root = viewChild.required<ElementRef<HTMLElement>>('statsRoot');
  private readonly counts = signal<number[]>(this.stats.map(() => 0));
  private observer?: IntersectionObserver;

  readonly displayValues = computed(() =>
    this.counts().map((value) => value.toLocaleString('en-US')),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const element = this.root().nativeElement;

      if (typeof IntersectionObserver === 'undefined') {
        this.counts.set(this.stats.map((stat) => stat.value));
        return;
      }

      this.observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          this.observer?.disconnect();
          this.animateCounts();
        },
        { threshold: 0.35 },
      );

      this.observer.observe(element);
    });

    destroyRef.onDestroy(() => this.observer?.disconnect());
  }

  private animateCounts(): void {
    const duration = 1500;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      this.counts.set(this.stats.map((stat) => Math.round(stat.value * eased)));

      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }
}
