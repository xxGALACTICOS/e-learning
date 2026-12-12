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

  it('should display the instructor name and compact details in the hero', () => {
    const hero = fixture.nativeElement.querySelector('app-instructor-hero');

    expect(hero.querySelector('h1').textContent).toContain('Dr. Maya Hassan');
    expect(hero.querySelector('.detail-badges').textContent).toContain('Egyptian Baccalaureate');
  });

  it('should theme the hero from the instructor subject', () => {
    const hero = fixture.nativeElement.querySelector('app-instructor-hero');

    expect(hero.querySelector('.formula').textContent).toContain('a² + b² = c²');
    expect(hero.querySelector('.symbol-icon')).toBeNull();
  });
});
