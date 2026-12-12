import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { E2eLesson, E2eTestStateService } from '../../e2e-test-state.service';

@Component({
  selector: 'app-watch-video-test',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './watch-video-test.html',
  styleUrl: './watch-video-test.css',
})
export class WatchVideoTestComponent {
  private readonly http = inject(HttpClient);
  readonly state = inject(E2eTestStateService);

  lessons = signal<E2eLesson[]>([]);
  selected = signal<E2eLesson | null>(null);
  watchUrl = signal('');
  status = signal('Idle');
  error = signal('');
  payload = signal<unknown>(null);

  loadLessons() {
    this.error.set('');
    const courseId = this.state.courseId();
    if (!courseId) { this.status.set('No courseId. Upload/create course first.'); return; }
    this.status.set('Loading lessons...');
    this.http.get<E2eLesson[]>(`/api/v1/e2e/courses/${courseId}/lessons`).subscribe({
      next: (lessons) => {
        this.lessons.set(lessons ?? []);
        this.payload.set(lessons);
        if (!lessons?.length) { this.status.set('No lessons found (confirm upload first).'); return; }
        const last = lessons[lessons.length - 1];
        this.selected.set(last);
        this.status.set(`Loaded ${lessons.length} lesson(s).`);
      },
      error: (e) => this.fail(e),
    });
  }

  watch(lesson?: E2eLesson) {
    this.error.set('');
    const courseId = this.state.courseId();
    const target = lesson ?? this.selected() ?? this.lessons()[this.lessons().length - 1];
    if (!courseId || !target) { this.status.set('Load lessons first.'); return; }
    this.selected.set(target);
    this.status.set(`Requesting watch URL for "${target.name}"...`);
    this.http.get<any>(`/api/v1/e2e/courses/${courseId}/lessons/${target.id}/watch`).subscribe({
      next: (res) => {
        this.watchUrl.set(res.url ?? '');
        this.state.lastWatchUrl.set(res.url ?? '');
        this.payload.set(res);
        this.status.set('Watch URL ready.');
      },
      error: (e) => this.fail(e),
    });
  }

  private fail(e: any) {
    const msg = e?.error?.detail || e?.error?.message || e?.message || 'Request failed';
    this.error.set(msg);
    this.status.set('Error');
    this.payload.set(e?.error ?? e);
  }
}
