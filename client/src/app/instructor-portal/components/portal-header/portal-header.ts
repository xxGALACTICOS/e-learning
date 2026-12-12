import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-portal-header',
  templateUrl: './portal-header.html',
})
export class PortalHeader {
  @Input({ required: true }) name!: string;
  @Input({ required: true }) initials!: string;
  @Input({ required: true }) specialization!: string;
  @Input({ required: true }) courseCount!: number;
  @Input({ required: true }) pendingSubmissions!: number;
}
