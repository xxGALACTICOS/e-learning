import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface AdminStudentEnrollment {
  courseId: string;
  courseName: string;
  enrolledAt: string;
}
export interface AdminStudent {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
  enrolledCoursesCount?: number;
  enrollments?: AdminStudentEnrollment[];
}
export interface AdminTeacher {
  id: number;
  userId: number | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  specialization: string | null;
  bio: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  registeredAt: string | null;
}
export interface AdminCourse {
  id: string;
  name: string;
  description: string;
  subject?: string | null;
  grade: string;
  price: number;
  coverImage: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  teacherId?: number | null;
  createdAt: string | null;
}
interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
export interface AdminAccessCode {
  id: number;
  code: string;
  courseId: string;
  batchId: string;
  used: boolean;
  usedBy: string | null;
  usedAt: string | null;
  createdAt: string;
}
export interface AdminCodeBatch {
  batchId: string;
  courseId: string;
  createdAt: string;
  codes: AdminAccessCode[];
}
export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  pendingTeachers: number;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly studentsState = signal<AdminStudent[]>([]);
  private readonly teachersState = signal<AdminTeacher[]>([]);
  private readonly coursesState = signal<AdminCourse[]>([]);
  private readonly statsState = signal<AdminStats | null>(null);
  private readonly batchesState = signal<AdminCodeBatch[]>([]);
  private readonly loadingState = signal({ stats: false, students: false, teachers: false, courses: false });
  private readonly errorState = signal({ stats: '', students: '', teachers: '', courses: '' });

  readonly students = this.studentsState.asReadonly();
  readonly teachers = this.teachersState.asReadonly();
  readonly courses = this.coursesState.asReadonly();
  readonly stats = this.statsState.asReadonly();
  readonly batches = this.batchesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly errors = this.errorState.asReadonly();
  readonly totalStudents = computed(() => this.stats()?.totalStudents ?? this.students().length);
  readonly totalTeachers = computed(() => this.stats()?.totalTeachers ?? this.teachers().length);
  readonly totalCourses = computed(() => this.stats()?.totalCourses ?? this.courses().length);

  constructor() {
    void this.loadDashboard();
    void this.loadStudents();
    void this.loadTeachers();
    void this.loadCourses();
  }

  async loadDashboard(): Promise<void> {
    this.setLoading('stats', true);
    try {
      this.statsState.set(await firstValueFrom(this.http.get<AdminStats>('/api/v1/admin/stats')));
      this.setError('stats', '');
    } catch (error) {
      this.setError('stats', this.message(error, 'تعذر تحميل إحصائيات لوحة التحكم.'));
    } finally { this.setLoading('stats', false); }
  }

  async loadStudents(): Promise<void> {
    this.setLoading('students', true);
    try {
      this.studentsState.set(await firstValueFrom(this.http.get<AdminStudent[]>('/api/v1/admin/students')));
      this.setError('students', '');
    } catch (error) {
      this.setError('students', this.message(error, 'تعذر تحميل بيانات الطلاب.'));
    } finally { this.setLoading('students', false); }
  }

  async loadTeachers(): Promise<void> {
    this.setLoading('teachers', true);
    try {
      const response = await firstValueFrom(this.http.get<Array<Omit<AdminTeacher, 'id'> & { teacherId: number }>>('/api/v1/admin/teachers'));
      this.teachersState.set(response.map(({ teacherId, ...teacher }) => ({ ...teacher, id: teacherId })));
      this.setError('teachers', '');
    } catch (error) {
      this.setError('teachers', this.message(error, 'تعذر تحميل بيانات المعلمين.'));
    } finally { this.setLoading('teachers', false); }
  }

  async loadCourses(grade?: string): Promise<void> {
    this.setLoading('courses', true);
    try {
      const baseParams = new HttpParams().set('size', 100);
      const firstParams = grade ? baseParams.set('grade', grade).set('page', 0) : baseParams.set('page', 0);
      const firstPage = await firstValueFrom(this.http.get<PageResponse<AdminCourse>>('/api/v1/courses', { params: firstParams }));
      const remainingPages = Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) => index + 1);
      const rest = await Promise.all(remainingPages.map(page => {
        const params = grade ? baseParams.set('grade', grade).set('page', page) : baseParams.set('page', page);
        return firstValueFrom(this.http.get<PageResponse<AdminCourse>>('/api/v1/courses', { params }));
      }));
      this.coursesState.set([...(firstPage.content ?? []), ...rest.flatMap(response => response.content ?? [])]);
      this.setError('courses', '');
      await this.loadAccessCodeBatches();
    } catch (error) {
      this.setError('courses', this.message(error, 'تعذر تحميل الكورسات.'));
    } finally { this.setLoading('courses', false); }
  }

  async loadAccessCodeBatches(): Promise<void> {
    try {
      const batches = await Promise.all(this.courses().map(course =>
        firstValueFrom(this.http.get<AdminCodeBatch[]>('/api/v1/access-codes', {
          params: new HttpParams().set('courseId', course.id),
        }))
      ));
      this.batchesState.set(batches.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch {
      this.batchesState.set([]);
    }
  }

  async generateAccessCodes(courseId: string, count: number): Promise<void> {
    await firstValueFrom(this.http.post<AdminCodeBatch>('/api/v1/access-codes/generate', { courseId, count }));
    await this.loadAccessCodeBatches();
  }

  async createTeacherInvite(data: {
    firstName?: string; lastName?: string; phone?: string; subject?: string; note?: string;
  }): Promise<{ inviteId: string; token: string; signupUrl: string; expiresAt: string }> {
    const response = await firstValueFrom(this.http.post<{ inviteId: string; token: string; signupUrl: string; expiresAt: string }>(
      '/api/v1/admin/teachers/invites', { ...data, frontendBaseUrl: window.location.origin },
    ));
    if (!response?.inviteId || !response.token || !response.signupUrl) {
      throw new Error('لم يتضمن رد الخادم رابط دعوة مكتمل للمعلم.');
    }
    return response;
  }

  async updateTeacher(id: number, data: Partial<Pick<AdminTeacher, 'firstName' | 'lastName' | 'phone' | 'bio'>> & { subject?: string; password?: string }): Promise<void> {
    await firstValueFrom(this.http.patch(`/api/v1/admin/teachers/${id}`, data));
    await Promise.all([this.loadTeachers(), this.loadDashboard()]);
  }

  async approveTeacher(id: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/v1/admin/teachers/${id}/approve`, {}));
    await Promise.all([this.loadTeachers(), this.loadDashboard()]);
  }

  async rejectTeacher(id: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/v1/admin/teachers/${id}/reject`, {}));
    await Promise.all([this.loadTeachers(), this.loadDashboard()]);
  }

  async deleteTeacher(id: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/v1/admin/teachers/${id}`));
    await Promise.all([this.loadTeachers(), this.loadDashboard()]);
  }

  async deleteStudent(id: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/v1/admin/students/${id}`));
    await Promise.all([this.loadStudents(), this.loadDashboard()]);
  }

  async enrollStudent(studentId: number, courseId: string): Promise<void> {
    await firstValueFrom(this.http.post(`/api/v1/admin/students/${studentId}/enrollments`, { courseId }));
    await this.loadStudents();
  }

  async unenrollStudent(studentId: number, courseId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/v1/admin/students/${studentId}/enrollments/${encodeURIComponent(courseId)}`));
    await this.loadStudents();
  }

  async createCourse(data: Omit<AdminCourse, 'id' | 'createdAt' | 'status'>): Promise<void> {
    await firstValueFrom(this.http.post('/api/v1/courses', data));
    await Promise.all([this.loadCourses(), this.loadDashboard()]);
  }

  async updateCourse(id: string, data: Partial<Omit<AdminCourse, 'id' | 'createdAt'>>): Promise<void> {
    await firstValueFrom(this.http.patch(`/api/v1/courses/${id}`, data));
    await Promise.all([this.loadCourses(), this.loadDashboard()]);
  }

  async updateCourseStatus(id: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'): Promise<void> {
    await firstValueFrom(this.http.patch(`/api/v1/courses/${id}/status`, { status }));
    await Promise.all([this.loadCourses(), this.loadDashboard()]);
  }

  async deleteCourse(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/v1/courses/${id}`));
    await Promise.all([this.loadCourses(), this.loadDashboard()]);
  }

  getStudentById(id: number) { return this.students().find(item => item.id === id); }
  getTeacherById(id: number) { return this.teachers().find(item => item.id === id); }
  getCourseById(id: string) { return this.courses().find(item => item.id === id); }

  private setLoading(key: keyof ReturnType<typeof this.loadingState>, value: boolean) {
    this.loadingState.update(state => ({ ...state, [key]: value }));
  }
  private setError(key: keyof ReturnType<typeof this.errorState>, value: string) {
    this.errorState.update(state => ({ ...state, [key]: value }));
  }
  private message(error: unknown, fallback: string): string {
    const candidate = error as { error?: { detail?: string; message?: string }; message?: string };
    return candidate?.error?.detail ?? candidate?.error?.message ?? candidate?.message ?? fallback;
  }
}
