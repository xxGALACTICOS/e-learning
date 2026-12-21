import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { InstructorProfileView, InstructorSubject } from '../../models/instructor.model';
import { InstructorHero } from './instructor-hero';

const BASE_INSTRUCTOR: InstructorProfileView = {
  id: 1,
  username: '1',
  name: 'Dr. Maya Hassan',
  image: 'https://example.com/maya.jpg',
  bio: 'Mathematics and science educator.',
  subject: 'math',
};

describe('InstructorHero', () => {
  let fixture: ComponentFixture<InstructorHero>;

  const instructorFor = (subject: InstructorSubject): InstructorProfileView => ({
    ...BASE_INSTRUCTOR,
    subject,
  });

  const renderSubject = (subject: InstructorSubject) => {
    fixture.componentRef.setInput('instructor', instructorFor(subject));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorHero],
    }).compileComponents();

    fixture = TestBed.createComponent(InstructorHero);
  });

  it('renders text formulas for math and science', () => {
    const subjects = [
      ['math', 'a² + b² = c²'],
      ['science', 'H₂O'],
    ] as const;

    for (const [subject, expectedSymbol] of subjects) {
      renderSubject(subject);

      const formulas = fixture.nativeElement.querySelectorAll('.formula');
      expect(formulas.length).toBe(10);
      expect(fixture.nativeElement.querySelector('.formula').textContent).toContain(expectedSymbol);
      expect(fixture.nativeElement.querySelector('.symbol-icon')).toBeNull();
    }
  });

  it('renders a distinct animated icon ring for english, arabic and history', () => {
    const iconSets = {
      english: [
        'quill',
        'bookmark',
        'alphabet',
        'quote',
        'speech',
        'nib',
        'scroll',
        'glasses',
        'typewriter',
        'inkwell',
      ],
      arabic: [
        'qalam',
        'lantern',
        'crescent',
        'star',
        'tile',
        'arch',
        'dallah',
        'beads',
        'astrolabe',
        'calligraphy',
      ],
      history: [
        'camel',
        'pyramid',
        'pharaoh',
        'ankh',
        'eye',
        'scarab',
        'obelisk',
        'barque',
        'lotus',
        'sun',
      ],
    } as const;

    const prefixes = { english: 'eng', arabic: 'ar', history: 'hist' } as const;
    const rendered: string[] = [];

    for (const [subject, symbols] of Object.entries(iconSets) as [
      keyof typeof iconSets,
      readonly string[],
    ][]) {
      renderSubject(subject);

      const glyphs = Array.from(
        fixture.nativeElement.querySelectorAll('.formula use') as NodeListOf<SVGUseElement>,
      );

      expect(glyphs.length).toBe(10);
      expect(glyphs.map((glyph) => glyph.getAttribute('href'))).toEqual(
        symbols.map((symbol) => `#${prefixes[subject]}-${symbol}`),
      );

      const slots = Array.from(
        fixture.nativeElement.querySelectorAll('.formula') as NodeListOf<HTMLElement>,
      ).map((slot) => slot.className.match(/\bg\d+\b/)?.[0]);
      expect(slots).toEqual(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10']);

      rendered.push(...glyphs.map((glyph) => glyph.getAttribute('href') ?? ''));
    }

    // Each subject draws its own shapes, so nothing is shared between the rings.
    expect(new Set(rendered).size).toBe(rendered.length);
  });

  it('shows the arabic label above the portrait and places the book from the theme', () => {
    renderSubject('arabic');

    const label = fixture.nativeElement.querySelector('.subject-label') as HTMLElement | null;
    expect(label?.textContent).toContain('لغة عربية');
    expect(label?.getAttribute('dir')).toBe('rtl');

    const book = fixture.nativeElement.querySelector('.geometry-base use') as SVGUseElement | null;
    expect(book?.getAttribute('href')).toBe('#subject-book');
    expect(book?.closest('g')?.parentElement?.getAttribute('transform')).toBe(
      'translate(238 185) scale(.9)',
    );

    renderSubject('english');
    expect(fixture.nativeElement.querySelector('.subject-label')).toBeNull();
    expect(fixture.nativeElement.querySelector('.geometry-base use')).not.toBeNull();

    renderSubject('math');
    expect(fixture.nativeElement.querySelector('.geometry-base use')).toBeNull();
  });
});
