import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-auth-layout',
  templateUrl: './auth-layout.html',
})
export class AuthLayout {
  @Input({ required: true }) heading!: string;
  @Input({ required: true }) submitLabel!: string;
  @Input({ required: true }) footerText!: string;
  @Input({ required: true }) footerLinkText!: string;
  @Input({ required: true }) footerLink!: string;
  @Input() submitDisabled = false;

  @Output() readonly submitted = new EventEmitter<void>();

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submitted.emit();
  }
}
