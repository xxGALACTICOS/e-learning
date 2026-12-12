import { AdminCodeBatch } from '../models/admin-code-batch.model';
import { AdminEnrollment } from '../models/admin-enrollment.model';
import { AdminAccessCode } from '../models/admin-access-code.model';
import { Injectable, signal, computed } from '@angular/core';
import { mockStudents, mockTeachers, mockAdminCourses } from '../../data/admin-mock-data';
import { AdminStudent } from '../models/admin-student.model';
import { AdminTeacher } from '../models/admin-teacher.model';
import { AdminCourse } from '../models/admin-course.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly studentsState = signal<AdminStudent[]>(mockStudents);
  private readonly teachersState = signal<AdminTeacher[]>(mockTeachers);
  private readonly coursesState = signal<AdminCourse[]>(mockAdminCourses);

  private lastTeacherId = Math.max(0, ...mockTeachers.map(t => t.id));

  readonly students = this.studentsState.asReadonly();
  readonly teachers = this.teachersState.asReadonly();
  readonly courses = this.coursesState.asReadonly();

  readonly totalStudents = computed(() => this.students().length);
  readonly totalTeachers = computed(() => this.teachers().length);
  readonly totalCourses = computed(() => this.courses().length);

  getStudentById(id: number) {
    return this.students().find(student => student.id === id);
  }

  getTeacherById(id: number) {
    return this.teachers().find(teacher => teacher.id === id);
  }

  getCourseById(id: string) {
    return this.courses().find(course => course.id === id);
  }

  addTeacher(teacher: Omit<AdminTeacher, 'id' | 'createdAt'>) {
    const id = ++this.lastTeacherId;
    const newTeacher: AdminTeacher = { ...teacher, id, createdAt: new Date().toISOString() };
    this.teachersState.update(teachers => [...teachers, newTeacher]);
  }

  updateTeacher(id: number, data: Omit<AdminTeacher, 'id' | 'createdAt'>) {
    this.teachersState.update(teachers =>
      teachers.map(teacher => teacher.id === id ? { ...teacher, ...data } : teacher)
    );
  }

  deleteTeacher(id: number) {
    this.teachersState.update(teachers => teachers.filter(teacher => teacher.id !== id));
  }

  private readonly enrollments = signal<AdminEnrollment[]>([
    {id:1,studentId:1,courseId:'1',enrolledAt:'2026-12-05'},
    {id:2,studentId:2,courseId:'2',enrolledAt:'2026-12-06'},
  ]);
  private readonly accessCodes = signal<AdminAccessCode[]>([]);
  private readonly batchesState = signal<AdminCodeBatch[]>([]);
  readonly codes = this.accessCodes.asReadonly();
  readonly batches = this.batchesState.asReadonly();

  generateCodes(courseId: string, count: number) {
    if (!this.getCourseById(courseId) ||
        !Number.isInteger(count) || count < 1 || count > 1000) return;
    const existing = new Set(this.codes().map(item => item.code));
    let id = Math.max(0, ...this.codes().map(item => item.id));
    const createdAt = new Date().toISOString();
    const batchId = crypto.randomUUID();
    const generated: AdminAccessCode[] = [];
    for (let i = 0; i < count; i++) {
      let code: string;
      do {
        code = crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
      } while (existing.has(code));
      existing.add(code);
      generated.push({ id: ++id, code, courseId, usedLectureId: null, batchId, usedBy: null, createdAt, usedAt: null });
    }
    this.accessCodes.update(list => [...generated, ...list]);
    this.batchesState.update(list => [{ id: batchId, courseId, createdAt }, ...list]);
  }

  updateStudent(id:number, data:Omit<AdminStudent,'id'|'createdAt'>) {
    this.studentsState.update(list => list.map(s => s.id === id ? {...s,...data} : s));
  }
  deleteStudent(id:number) {
    this.studentsState.update(list => list.filter(s => s.id !== id));
    this.enrollments.update(list => list.filter(e => e.studentId !== id));
  }
  getStudentCourses(studentId:number) {
    return this.enrollments().filter(e => e.studentId === studentId);
  }
  enrollStudent(studentId:number, courseId:string):string {
    if (!this.getStudentById(studentId)) return 'Student not found.';
    if (!this.getCourseById(courseId)) return 'Course not found.';
    if (this.getStudentCourses(studentId).some(e => e.courseId === courseId)) return 'Student is already enrolled in this course.';
    const now = new Date().toISOString();
    const id = Math.max(0,...this.enrollments().map(e => e.id))+1;
    this.enrollments.update(list => [...list,{id,studentId,courseId,enrolledAt:now}]);
    return '';
  }

  addCourse(data: Omit<AdminCourse, 'id' | 'createdAt'>) {
    this.coursesState.update(list => [...list, { ...data, id: crypto.randomUUID(), createdAt: new Date().toISOString() }]);
  }

  updateCourse(id: string, data: Omit<AdminCourse, 'id' | 'createdAt'>) {
    this.coursesState.update(list => list.map(course => course.id === id ? { ...course, ...data } : course));
  }

  deleteCourse(id: string): string {
    if (this.enrollments().some(e => e.courseId === id)) {
      return 'Cannot delete a course with enrolled students.';
    }
    this.accessCodes.update(list => list.filter(code => code.courseId !== id));
    this.batchesState.update(list => list.filter(batch => batch.courseId !== id));
    this.coursesState.update(list => list.filter(course => course.id !== id));
    return '';
  }
}


