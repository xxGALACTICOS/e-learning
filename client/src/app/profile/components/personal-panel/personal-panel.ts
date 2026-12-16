import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroInformationCircleMicro, heroPencilSquareMicro } from '@ng-icons/heroicons/micro';
import { ApiGrade } from '../../../courses/models/course-api.model';
import { GRADE_TO_YEAR, gradeFromYear } from '../../../courses/services/course-api.adapter';
import { ProfileField } from '../../models/profile.model';
import { ApiUpdateStudentProfilePayload } from '../../services/student-api.service';

export interface EditableProfile {
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
}

const GRADE_OPTIONS: ApiGrade[] = ['PREP_1', 'PREP_2', 'PREP_3', 'SEC_1', 'SEC_2', 'SEC_3'];

@Component({
  imports: [ReactiveFormsModule, NgIcon],
  viewProviders: [provideIcons({ heroInformationCircleMicro, heroPencilSquareMicro })],
  selector: 'app-personal-panel',
  styleUrl: './personal-panel.css',
  templateUrl: './personal-panel.html',
})
export class PersonalPanel {
  @Input({ required: true }) fields!: ProfileField[];
  @Input() isLoggedIn = false;
  @Input() editableProfile: EditableProfile | null = null;
  @Output() save = new EventEmitter<ApiUpdateStudentProfilePayload>();

  readonly editing = signal(false);
  readonly formError = signal<string | null>(null);
  readonly gradeOptions = GRADE_OPTIONS;

  readonly form = new FormGroup({
    firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^01[0125]\d{8}$/)],
    }),
    year: new FormControl<ApiGrade>('SEC_3', { nonNullable: true, validators: [Validators.required] }),
  });

  yearLabel(grade: ApiGrade): string {
    return GRADE_TO_YEAR[grade] ?? grade;
  }

  startEdit(): void {
    const profile = this.editableProfile;
    this.formError.set(null);
    this.form.reset({
      firstName: profile?.firstName ?? '',
      lastName: profile?.lastName ?? '',
      phone: profile?.phone ?? '',
      year: gradeFromYear(profile?.year ?? '') ?? 'SEC_3',
    });
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.formError.set(null);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Enter your name, a valid 11-digit Egyptian mobile number, and your year.');
      return;
    }
    const values = this.form.getRawValue();
    this.formError.set(null);
    this.editing.set(false);
    this.save.emit({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim(),
      year: values.year,
    });
  }
}
