import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

// Swiper's browser custom element relies on DOM APIs that jsdom does not implement.
vi.mock('swiper/element/bundle', () => ({ register: vi.fn() }));

import { InstructorSection } from './instructor-section';

describe('InstructorSection', () => {
  let component: InstructorSection;
  let fixture: ComponentFixture<InstructorSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorSection],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(InstructorSection);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/public/instructors').flush([]);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
