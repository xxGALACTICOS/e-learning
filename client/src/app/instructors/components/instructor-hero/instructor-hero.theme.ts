import type { InstructorSubject } from '../../models/instructor.model';

export interface InstructorSubjectTheme {
  /** Plain text for formula subjects, or sprite keys when `iconPrefix` is set. */
  symbols: readonly string[];
  /** Sprite id prefix; when absent, symbols render as text. */
  iconPrefix?: string;
  /** Native-script label shown above the portrait, e.g. "لغة عربية". */
  label?: string;
  /** Text direction for the label and symbol ring; defaults to ltr. */
  dir?: 'rtl' | 'ltr';
  /** Placement of the shared open-book motif layered behind the portrait. */
  bookTransform?: string;
}

/**
 * Each subject owns its own symbol vocabulary so no shape is shared between
 * themes. Icon subjects reuse the same ring layout (see `g1`–`g10` in the css).
 */
export const INSTRUCTOR_SUBJECT_THEMES: Record<InstructorSubject, InstructorSubjectTheme> = {
  math: {
    symbols: [
      'a² + b² = c²',
      '∫ f(x) dx',
      'Δ = b² − 4ac',
      'lim x → ∞',
      'Σ xᵢ',
      'f′(x) = dy/dx',
      '√(x² + y²)',
      'π · r²',
      'sin² θ + cos² θ = 1',
      'E = mc²',
    ],
  },
  science: {
    symbols: ['H₂O', 'DNA', 'O₂', 'E = mc²', 'NaCl', 'F = ma', 'CO₂', 'pH 7', 'λ = c / f', '10⁻⁹ m'],
  },
  english: {
    iconPrefix: 'eng',
    bookTransform: 'translate(-160 185) scale(.9)',
    symbols: [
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
  },
  arabic: {
    iconPrefix: 'ar',
    label: 'لغة عربية',
    dir: 'rtl',
    bookTransform: 'translate(238 185) scale(.9)',
    symbols: [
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
  },
  history: {
    iconPrefix: 'hist',
    symbols: ['camel', 'pyramid', 'pharaoh', 'ankh', 'eye', 'scarab', 'obelisk', 'barque', 'lotus', 'sun'],
  },
};
