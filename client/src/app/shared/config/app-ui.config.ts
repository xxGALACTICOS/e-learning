import { StudioGrade } from '../../instructor-portal/models/instructor-portal.model';
import { ProfileTabItem } from '../../profile/models/profile.model';

/** Static navigation tabs for the student profile page. */
export const PROFILE_TABS: ProfileTabItem[] = [
  { id: 'progress', label: 'التقدم والتحليلات', icon: 'heroChartBarMicro' },
  { id: 'homeworks', label: 'واجباتي', icon: 'heroClipboardDocumentCheckMicro' },
  { id: 'grades', label: 'الدرجات والاختبارات', icon: 'heroAcademicCapMicro' },
  { id: 'personal', label: 'البيانات الشخصية', icon: 'heroUserMicro' },
];

/** Canonical academic year labels aligned with backend GradeEnum. */
export const ACADEMIC_YEARS: string[] = [
  'الثالث الابتدائي',
  'الرابع الابتدائي',
  'الخامس الابتدائي',
  'السادس الابتدائي',
  'الأول الإعدادي',
  'الثاني الإعدادي',
  'الثالث الإعدادي',
  'الأول الثانوي',
  'الثاني الثانوي',
  'الثالث الثانوي',
];

export const COURSE_TERMS: string[] = ['الترم الأول', 'الترم الثاني', 'المراجعة النهائية'];

/** Static UI presentation metadata for instructor studio grade folders. */
export const STUDIO_GRADES: StudioGrade[] = [
  {
    id: 'prep-1',
    code: 'PREP-01',
    label: 'الأول الإعدادي',
    stage: 'المرحلة الإعدادية',
    description:
      'تأسيس الرياضيات والأعداد النسبية والتعبيرات الجبرية والعلوم الأساسية.',
    icon: 'heroCalculatorMicro',
    accentColor: 'blue',
  },
  {
    id: 'prep-2',
    code: 'PREP-02',
    label: 'الثاني الإعدادي',
    stage: 'المرحلة الإعدادية',
    description:
      'التحليل والأعداد الحقيقية ونظريات التشابه والهندسة المتوسطة.',
    icon: 'heroAcademicCapMicro',
    accentColor: 'indigo',
  },
  {
    id: 'prep-3',
    code: 'PREP-03',
    label: 'الثالث الإعدادي',
    stage: 'المرحلة الإعدادية',
    description:
      'منهج الشهادة الإعدادية في الجبر وحساب المثلثات وهندسة الدائرة.',
    icon: 'heroTrophyMicro',
    featuredBadge: 'الشهادة الإعدادية',
    accentColor: 'emerald',
  },
  {
    id: 'sec-1',
    code: 'SEC-01',
    label: 'الأول الثانوي',
    stage: 'المرحلة الثانوية',
    description:
      'المصفوفات والهندسة التحليلية والمتجهات والروابط الكيميائية ومهارات الحل.',
    icon: 'heroBeakerMicro',
    accentColor: 'blue',
  },
  {
    id: 'sec-2',
    code: 'SEC-02',
    label: 'الثاني الثانوي',
    stage: 'المرحلة الثانوية',
    description:
      'الحركة والميكانيكا والشغل والطاقة وأساسيات التفاضل والمراجعات المنظمة.',
    icon: 'heroBoltMicro',
    accentColor: 'indigo',
  },
  {
    id: 'sec-3',
    code: 'SEC-03',
    label: 'الثالث الثانوي',
    stage: 'المرحلة الثانوية',
    description:
      'مسارات الثانوية العامة الكاملة، معسكرات المراجعة المكثفة، وبنوك الاختبارات.',
    icon: 'heroSparklesMicro',
    featuredBadge: 'الثانوية العامة',
    accentColor: 'amber',
  },
];
