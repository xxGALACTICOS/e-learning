import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { INSTRUCTOR_DETAILS, InstructorDetailGroup } from '../../../data/mock-data';
import { InstructorPortalService } from '../../services/instructor-portal.service';

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './instructor-settings-page.html',
})
export class InstructorSettingsPage {
  private readonly portalService = inject(InstructorPortalService);

  readonly detailOptions = INSTRUCTOR_DETAILS;
  readonly statusMessage = signal<string | null>(null);

  readonly profileForm = new FormGroup({
    name: new FormControl(this.portalService.instructor().name, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    image: new FormControl(this.portalService.instructor().image, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    bio: new FormControl(this.portalService.instructor().bio, {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly selectedDetails = signal<Record<string, string[]>>(
    Object.fromEntries(
      this.detailOptions.map(({ title }) => [
        title,
        this.portalService.instructorDetails().find((group) => group.title === title)?.badges ?? [],
      ]),
    ),
  );

  isSelected(title: string, option: string): boolean {
    return (this.selectedDetails()[title] ?? []).includes(option);
  }

  toggleDetail(title: string, option: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedDetails.update((details) => {
      const selected = details[title] ?? [];
      return {
        ...details,
        [title]: checked ? [...selected, option] : selected.filter((item) => item !== option),
      };
    });
  }

  saveProfile(): void {
    for (const control of Object.values(this.profileForm.controls)) {
      if (!control.value.trim()) control.setErrors({ required: true });
    }

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const values = this.profileForm.getRawValue();
    const details: InstructorDetailGroup[] = this.detailOptions.map(({ title }) => ({
      title,
      badges: [...(this.selectedDetails()[title] ?? [])],
    }));

    this.portalService.updateInstructorProfile(
      {
        name: values.name.trim(),
        image: values.image.trim(),
        bio: values.bio.trim(),
      },
      details,
    );
    this.statusMessage.set('Your profile has been updated.');
  }
}
