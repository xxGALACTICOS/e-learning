import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Hero } from './hero';

describe('Hero', () => {
  let component: Hero;
  let fixture: ComponentFixture<Hero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Hero],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Hero);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and display full-bleed hero artwork with auth actions', () => {
    expect(component).toBeTruthy();
    const host = fixture.nativeElement as HTMLElement;
    const img = host.querySelector('img[src="images/hero.png"]');
    expect(img).toBeTruthy();
    expect(host.textContent).toContain('تسجيل الدخول');
    expect(host.textContent).toContain('إنشاء حساب');
  });
});
