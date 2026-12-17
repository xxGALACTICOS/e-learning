import { Component, Input } from '@angular/core';
import type {
  InstructorDetailGroup,
  InstructorProfileView,
  InstructorSubject,
} from '../../models/instructor.model';
import { INSTRUCTOR_SUBJECT_THEMES, type InstructorSubjectTheme } from './instructor-hero.theme';

@Component({
  selector: 'app-instructor-hero',
  templateUrl: './instructor-hero.html',
  styleUrl: './instructor-hero.css',
})
export class InstructorHero {
  @Input() instructor: InstructorProfileView = {
    username: '',
    name: '',
    image: '',
    bio: '',
    subject: 'math',
  };
  @Input() instructorDetails: InstructorDetailGroup[] = [];

  /** The theme follows the instructor, so the hero can never drift out of sync. */
  get subject(): InstructorSubject {
    return this.instructor.subject ?? 'math';
  }

  get theme(): InstructorSubjectTheme {
    return INSTRUCTOR_SUBJECT_THEMES[this.subject];
  }

  get subjectSymbols(): readonly string[] {
    return this.theme.symbols;
  }

  get iconPrefix(): string | undefined {
    return this.theme.iconPrefix;
  }

  get label(): string | undefined {
    return this.theme.label;
  }

  get dir(): 'rtl' | 'ltr' {
    return this.theme.dir ?? 'ltr';
  }

  get bookTransform(): string | undefined {
    return this.theme.bookTransform;
  }

  /** Glyphs get their own slots because they read better as a ring around the portrait. */
  get slotPrefix(): string {
    return this.iconPrefix ? 'g' : 'f';
  }

  get portrait(): string {
    return this.instructor.image?.trim() ?? '';
  }

  get initials(): string {
    return this.instructor.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'T';
  }
}
