import { NgClass } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroChevronRightMicro } from '@ng-icons/heroicons/micro';

export interface PortalBreadcrumb {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-portal-breadcrumbs',
  imports: [NgClass, RouterLink, NgIcon],
  viewProviders: [provideIcons({ heroChevronRightMicro })],
  templateUrl: './portal-breadcrumbs.html',
})
export class PortalBreadcrumbs {
  readonly items = input.required<PortalBreadcrumb[]>();
}
