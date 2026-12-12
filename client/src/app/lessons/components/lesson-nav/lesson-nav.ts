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

  get videos(): LessonItem[] {
    return this.lecture.items.filter((item) => item.type !== 'quiz' && item.status !== 'Draft');
  }

  get homework(): LessonItem[] {
    return this.lecture.items.filter((item) => item.type === 'quiz' && item.status !== 'Draft');
  }
}
