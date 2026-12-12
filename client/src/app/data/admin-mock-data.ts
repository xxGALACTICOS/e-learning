import { AdminStudent } from '../admin/models/admin-student.model';
import { AdminTeacher } from '../admin/models/admin-teacher.model';
import { AdminCourse } from '../admin/models/admin-course.model';

export const mockStudents: AdminStudent[] = [
  { id: 1, firstName: 'Ahmed', lastName: 'Ali', phone: '01000000001', year: 'SEC_1', createdAt: '2026-12-01' },
  { id: 2, firstName: 'Omar', lastName: 'Hassan', phone: '01000000002', year: 'SEC_2', createdAt: '2026-12-03' },
  { id: 3, firstName: 'Youssef', lastName: 'Adel', phone: '01000000003', year: 'SEC_3', createdAt: '2026-12-05' },
  { id: 4, firstName: 'Mostafa', lastName: 'Ibrahim', phone: '01000000004', year: 'SEC_1', createdAt: '2026-12-07' },
  { id: 5, firstName: 'Mahmoud', lastName: 'Samir', phone: '01000000005', year: 'SEC_2', createdAt: '2026-12-07' },
  { id: 6, firstName: 'Karim', lastName: 'Tarek', phone: '01000000006', year: 'SEC_3', createdAt: '2026-12-07' },
  { id: 7, firstName: 'Hassan', lastName: 'Khaled', phone: '01000000007', year: 'SEC_1', createdAt: '2026-12-07' },
  { id: 8, firstName: 'Ali', lastName: 'Mostafa', phone: '01000000008', year: 'SEC_2', createdAt: '2026-12-07' },
  { id: 9, firstName: 'Amr', lastName: 'Nasser', phone: '01000000009', year: 'SEC_3', createdAt: '2026-12-07' },
  { id: 10, firstName: 'Mariam', lastName: 'Ahmed', phone: '01000000010', year: 'SEC_1', createdAt: '2026-12-07' },
  { id: 11, firstName: 'Nour', lastName: 'Hassan', phone: '01000000011', year: 'SEC_2', createdAt: '2026-12-07' },
  { id: 12, firstName: 'Salma', lastName: 'Adel', phone: '01000000012', year: 'SEC_3', createdAt: '2026-12-07' },
  { id: 13, firstName: 'Farah', lastName: 'Mohamed', phone: '01000000013', year: 'SEC_1', createdAt: '2026-12-07' },
  { id: 14, firstName: 'Malak', lastName: 'Omar', phone: '01000000014', year: 'SEC_2', createdAt: '2026-12-07' },
  { id: 15, firstName: 'Jana', lastName: 'Ibrahim', phone: '01000000015', year: 'SEC_3', createdAt: '2026-12-07' },
];

export const mockTeachers: AdminTeacher[] = [
  { id: 1, firstName: 'Mohamed', lastName: 'Ahmed', email: 'mohamed@example.com', createdAt: '2026-11-01' },
  { id: 2, firstName: 'Ahmed', lastName: 'Hassan', email: 'ahmed@example.com', createdAt: '2026-11-05' },
  { id: 3, firstName: 'Omar', lastName: 'Ali', email: 'omar@example.com', createdAt: '2026-11-10' },
];

export const mockAdminCourses: AdminCourse[] = [
  { id: '1', name: 'Mathematics Fundamentals', description: 'Introduction to mathematics', grade: 'SEC_1', price: 200, coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=85', createdAt: '2026-11-15' },
  { id: '2', name: 'Physics Fundamentals', description: 'Introduction to physics', grade: 'SEC_2', price: 250, coverImage: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=85', createdAt: '2026-11-20' },
  { id: '3', name: 'Introduction to Chemistry', description: 'Basic chemistry concepts', grade: 'SEC_3', price: 200, coverImage: 'https://files.eduact.me/classrooms/blob1788445697133.webp', createdAt: '2026-12-01' },
  { id: '4', name: 'Algebra Essentials', description: 'Equations and algebraic expressions', grade: 'SEC_1', price: 180, coverImage: null, createdAt: '2026-12-02' },
  { id: '5', name: 'Mechanics', description: 'Motion, forces and energy', grade: 'SEC_2', price: 220, coverImage: null, createdAt: '2026-12-03' },
  { id: '6', name: 'Organic Chemistry', description: 'Carbon compounds and reactions', grade: 'SEC_3', price: 250, coverImage: null, createdAt: '2026-12-04' },
  { id: '7', name: 'Geometry', description: 'Shapes, angles and proofs', grade: 'SEC_1', price: 200, coverImage: null, createdAt: '2026-12-05' },
  { id: '8', name: 'Electricity and Magnetism', description: 'Electric circuits and magnetic fields', grade: 'SEC_2', price: 240, coverImage: null, createdAt: '2026-12-06' },
  { id: '9', name: 'Chemical Equilibrium', description: 'Equilibrium and reaction rates', grade: 'SEC_3', price: 230, coverImage: null, createdAt: '2026-12-07' },
  { id: '10', name: 'Trigonometry', description: 'Trigonometric functions and identities', grade: 'SEC_1', price: 190, coverImage: null, createdAt: '2026-12-08' },
  { id: '11', name: 'Waves and Optics', description: 'Light, sound and wave properties', grade: 'SEC_2', price: 220, coverImage: null, createdAt: '2026-12-09' },
  { id: '12', name: 'Electrochemistry', description: 'Redox reactions and electrochemical cells', grade: 'SEC_3', price: 250, coverImage: null, createdAt: '2026-12-10' },
];







