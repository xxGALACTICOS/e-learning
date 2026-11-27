import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { InstructorPage } from './instructor-page';

describe('InstructorPage', () => {
  let component: InstructorPage;
  let fixture: ComponentFixture<InstructorPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorPage],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ username: 'dr-maya-hassan' }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InstructorPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the instructor username from the route', () => {
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('dr-maya-hassan');
  });
});
