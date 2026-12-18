import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AdminCourse, AdminService, AdminStudent } from '../../services/admin.service';
import { Students } from './students';

describe('Admin Students page', () => {
  const studentsSignal = signal<AdminStudent[]>([]);
  const coursesSignal = signal<AdminCourse[]>([]);
  const loadingSignal = signal({ stats: false, students: false, teachers: false, courses: false });
  const errorsSignal = signal({ stats: '', students: '', teachers: '', courses: '' });

  const mockAdminService = {
    students: studentsSignal.asReadonly(),
    courses: coursesSignal.asReadonly(),
    loading: loadingSignal.asReadonly(),
    errors: errorsSignal.asReadonly(),
    totalStudents: () => studentsSignal().length,
    getStudentById: (id: number) => studentsSignal().find(s => s.id === id),
    getCourseById: (id: string) => coursesSignal().find(c => c.id === id),
    loadStudents: vi.fn().mockResolvedValue(undefined),
    loadCourses: vi.fn().mockResolvedValue(undefined),
    enrollStudent: vi.fn(),
    unenrollStudent: vi.fn(),
    deleteStudent: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    studentsSignal.set([
      {
        id: 1,
        firstName: 'أحمد',
        lastName: 'علي',
        phone: '01012345678',
        year: 'SEC_3',
        enrolledCoursesCount: 1,
        enrollments: [
          { courseId: 'c-1', courseName: 'الفيزياء', enrolledAt: '2026-04-01T10:00:00' },
        ],
      },
    ]);
    coursesSignal.set([
      { id: 'c-1', name: 'الفيزياء', description: 'شرح', grade: 'SEC_3', price: 200, coverImage: null, status: 'PUBLISHED', createdAt: null },
      { id: 'c-2', name: 'الكيمياء', description: 'شرح', grade: 'SEC_2', price: 150, coverImage: null, status: 'DRAFT', createdAt: null },
    ]);

    TestBed.configureTestingModule({
      imports: [Students],
      providers: [{ provide: AdminService, useValue: mockAdminService }],
    });
  });

  it('lists only unenrolled courses in availableCourses and enrolls a student', async () => {
    const fixture = TestBed.createComponent(Students);
    const component = fixture.componentInstance;
    const student = studentsSignal()[0];

    component.openEnrollmentsDialog(student);
    expect(component.availableCourses().map(c => c.id)).toEqual(['c-2']);

    mockAdminService.enrollStudent.mockImplementation(async () => {
      studentsSignal.set([
        {
          ...student,
          enrolledCoursesCount: 2,
          enrollments: [
            ...(student.enrollments ?? []),
            { courseId: 'c-2', courseName: 'الكيمياء', enrolledAt: '2026-04-02T10:00:00' },
          ],
        },
      ]);
    });

    component.selectedCourseId.set('c-2');
    await component.enrollInSelectedCourse();

    expect(mockAdminService.enrollStudent).toHaveBeenCalledWith(1, 'c-2');
    expect(component.selectedCourseId()).toBe('');
    expect(component.availableCourses()).toEqual([]);
    expect(component.selectedEnrollments().length).toBe(2);
  });

  it('removes a student enrollment after confirmation', async () => {
    const fixture = TestBed.createComponent(Students);
    const component = fixture.componentInstance;
    const student = studentsSignal()[0];
    const enrollment = student.enrollments![0];

    component.openEnrollmentsDialog(student);
    component.requestRemoveEnrollment(enrollment.courseId);
    expect(component.pendingRemoveCourseId()).toBe('c-1');

    mockAdminService.unenrollStudent.mockImplementation(async () => {
      studentsSignal.set([{ ...student, enrolledCoursesCount: 0, enrollments: [] }]);
    });

    await component.confirmRemoveEnrollment(enrollment);

    expect(mockAdminService.unenrollStudent).toHaveBeenCalledWith(1, 'c-1');
    expect(component.pendingRemoveCourseId()).toBeNull();
    expect(component.selectedEnrollments()).toEqual([]);
  });

  it('deletes a student permanently and closes the delete dialog', async () => {
    const fixture = TestBed.createComponent(Students);
    const component = fixture.componentInstance;
    const student = studentsSignal()[0];

    component.openDeleteDialog(student);
    expect(component.showDeleteDialog).toBe(true);

    mockAdminService.deleteStudent.mockImplementation(async () => {
      studentsSignal.set([]);
    });

    await component.deleteStudent();

    expect(mockAdminService.deleteStudent).toHaveBeenCalledWith(1);
    expect(component.showDeleteDialog).toBe(false);
    expect(component.selectedStudent()).toBeNull();
  });
});
