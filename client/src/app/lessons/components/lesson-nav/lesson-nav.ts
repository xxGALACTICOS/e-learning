import { NgTemplateOutlet } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  heroCheckCircleMicro,
  heroChevronDownMicro,
  heroLockClosedMicro,
} from '@ng-icons/heroicons/micro';
import { Lecture } from '../../../lectures/models/lecture.model';
import { LessonItem } from '../../models/lesson.model';

@Component({
  selector: 'app-lesson-nav',
  imports: [NgTemplateOutlet, RouterLink, NgIcon],
  viewProviders: [
    provideIcons({ heroCheckCircleMicro, heroChevronDownMicro, heroLockClosedMicro }),
  ],
  templateUrl: './lesson-nav.html',
  styleUrl: './lesson-nav.css',
})
export class LessonNav {
  @Input({ required: true }) lecture!: Lecture;
  @Input({ required: true }) courseId!: string;
  @Input() activeLessonId?: string;
  @Input() isPurchased = false;

  get sections(): { id: string; title: string; items: LessonItem[] }[] {
    return (this.lecture.sections ?? [])
      .map((section) => ({
        id: section.id,
        title: section.title,
        items: this.lecture.items.filter(
          (item) => item.sectionId === section.id && item.status !== 'Draft',
        ),
      }))
      .filter((section) => section.items.length > 0);
  }

  get videos(): LessonItem[] {
    return this.lecture.items.filter(
      (item) =>
        item.type !== 'quiz' &&
        item.type !== 'homework' &&
        item.status !== 'Draft' &&
        !this.inSection(item),
    );
  }

  get homework(): LessonItem[] {
    return this.lecture.items.filter(
      (item) =>
        (item.type === 'quiz' || item.type === 'homework') &&
        item.status !== 'Draft' &&
        !this.inSection(item),
    );
  }

  private inSection(item: LessonItem): boolean {
    return (
      !!item.sectionId && !!this.lecture.sections?.some((section) => section.id === item.sectionId)
    );
  }
}
