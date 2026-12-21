import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

// Swiper's browser custom element requires APIs that jsdom does not provide.
vi.mock('swiper/element/bundle', () => ({ register: vi.fn() }));

import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders hero first, then teachers before courses', () => {
    const host = fixture.nativeElement as HTMLElement;
    const hero = host.querySelector('app-hero');
    const teachers = host.querySelector('app-instructor-section');
    const courses = host.querySelector('app-courses-section');

    expect(hero).toBeTruthy();
    expect(teachers).toBeTruthy();
    expect(courses).toBeTruthy();
    expect(
      hero!.compareDocumentPosition(teachers!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      teachers!.compareDocumentPosition(courses!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
