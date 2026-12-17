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

  it('should create and display corex64 brand logo and headline', () => {
    expect(component).toBeTruthy();
    const host = fixture.nativeElement as HTMLElement;
    const logo = host.querySelector('img[alt="corex64 Logo"]');
    expect(logo).toBeTruthy();
    expect(host.textContent).toContain('corex64');
  });
});
