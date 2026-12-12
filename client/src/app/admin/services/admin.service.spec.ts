import { describe, it, expect, beforeEach } from 'vitest';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  beforeEach(() => { service = new AdminService(); });

  it('adds, updates and deletes teachers without reusing IDs', () => {
    const data = { firstName: 'Test', lastName: 'Teacher', email: 'test@example.com' };
    service.addTeacher(data);
    const teacher = service.teachers().at(-1)!;
    service.updateTeacher(teacher.id, { ...data, firstName: 'Updated' });
    expect(service.getTeacherById(teacher.id)?.firstName).toBe('Updated');
    service.deleteTeacher(teacher.id);
    expect(service.getTeacherById(teacher.id)).toBeUndefined();
    service.addTeacher(data);
    expect(service.teachers().at(-1)!.id).toBeGreaterThan(teacher.id);
  });

  it('prevents duplicate and invalid enrollments', () => {
    expect(service.enrollStudent(1, '1')).not.toBe('');
    expect(service.enrollStudent(-1, '1')).not.toBe('');
    expect(service.enrollStudent(1, 'missing')).not.toBe('');
    expect(service.enrollStudent(1, '2')).toBe('');
    expect(service.getStudentCourses(1).some(e => e.courseId === '2')).toBe(true);
  });

  it('removes enrollments when deleting a student', () => {
    service.deleteStudent(1);
    expect(service.getStudentById(1)).toBeUndefined();
    expect(service.getStudentCourses(1)).toHaveLength(0);
  });

  it('updates and deletes an unassigned course and protects enrolled courses', () => {
    const data = { name: 'Test course', description: 'Test', grade: 'SEC_1', price: 100, coverImage: null };
    service.addCourse(data);
    const course = service.courses().at(-1)!;
    service.updateCourse(course.id, { ...data, price: 150 });
    expect(service.getCourseById(course.id)?.price).toBe(150);
    service.generateCodes(course.id, 2);
    expect(service.deleteCourse(course.id)).toBe('');
    expect(service.getCourseById(course.id)).toBeUndefined();
    expect(service.codes().some(c => c.courseId === course.id)).toBe(false);
    expect(service.deleteCourse('1')).not.toBe('');
  });

  it('generates unique unused codes and rejects invalid requests', () => {
    const initial = service.codes().length;
    service.generateCodes('1', 100);
    service.generateCodes('2', 10);
    const codes = service.codes();
    expect(codes).toHaveLength(initial + 110);
    expect(service.batches()).toHaveLength(2);
    expect(new Set(codes.map(c => c.code)).size).toBe(codes.length);
    expect(codes.slice(0, 110).every(c => c.usedBy === null && c.usedAt === null && c.usedLectureId === null)).toBe(true);
    service.generateCodes('1', 1001);
    service.generateCodes('missing', 1);
    service.generateCodes('1', 1.5);
    expect(service.codes()).toHaveLength(initial + 110);
  });
});



