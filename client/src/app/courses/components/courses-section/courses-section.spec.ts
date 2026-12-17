import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CoursesSection } from './courses-section';

describe('CoursesSection', () => {
  let component: CoursesSection;
  let fixture: ComponentFixture<CoursesSection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CoursesSection],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CoursesSection);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
