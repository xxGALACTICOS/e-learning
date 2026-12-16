import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminApiService } from './admin-api.service';

describe('AdminApiService', () => {
  let service: AdminApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists, updates and deletes teachers', async () => {
    const listPending = service.listTeachers();
    const listReq = http.expectOne('/api/v1/admin/teachers');
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);
    await listPending;

    const updatePending = service.updateTeacher(4, {
      firstName: 'Omar',
      subject: 'MATHEMATICS',
    });
    const updateReq = http.expectOne('/api/v1/admin/teachers/4');
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({ firstName: 'Omar', subject: 'MATHEMATICS' });
    updateReq.flush({ teacherId: 4, firstName: 'Omar', subject: 'Mathematics', status: 'APPROVED' });
    expect((await updatePending).teacherId).toBe(4);

    const deletePending = service.deleteTeacher(4);
    const deleteReq = http.expectOne('/api/v1/admin/teachers/4');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await deletePending;
  });

  it('lists students and loads dashboard stats', async () => {
    const studentsPending = service.listStudents();
    const studentsReq = http.expectOne('/api/v1/admin/students');
    expect(studentsReq.request.method).toBe('GET');
    studentsReq.flush([
      { id: 1, firstName: 'Maya', lastName: 'Hassan', phone: '01111111111', email: null, year: 'SEC_1' },
    ]);
    expect((await studentsPending)[0].year).toBe('SEC_1');

    const statsPending = service.getStats();
    const statsReq = http.expectOne('/api/v1/admin/stats');
    expect(statsReq.request.method).toBe('GET');
    statsReq.flush({ totalStudents: 1, totalTeachers: 2, totalCourses: 3, pendingTeachers: 0 });
    expect((await statsPending).totalCourses).toBe(3);
  });

  it('generates and lists access-code batches', async () => {
    const generatePending = service.generateAccessCodes('course-1', 2);
    const generateReq = http.expectOne('/api/v1/access-codes/generate');
    expect(generateReq.request.method).toBe('POST');
    expect(generateReq.request.body).toEqual({ courseId: 'course-1', count: 2 });
    generateReq.flush({
      batchId: 'batch-1',
      courseId: 'course-1',
      createdAt: '2026-12-16T12:00:00',
      codes: [
        {
          id: 1,
          code: 'ABCD-EFGH-IJKL',
          courseId: 'course-1',
          batchId: 'batch-1',
          used: false,
          usedBy: null,
          usedAt: null,
          createdAt: '2026-12-16T12:00:00',
        },
      ],
    });
    expect((await generatePending).batchId).toBe('batch-1');

    const listPending = service.listAccessCodeBatches('course-1');
    const listReq = http.expectOne('/api/v1/access-codes?courseId=course-1');
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);
    expect(await listPending).toEqual([]);
  });
  it('updates and deletes students, manages enrollments and reviews teachers', async () => {
    const updatePending = service.updateStudent(1, {
      firstName: 'Sara',
      lastName: 'Ali',
      phone: '01111111111',
      year: 'SEC_2',
    });
    const updateReq = http.expectOne('/api/v1/admin/students/1');
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body.year).toBe('SEC_2');
    updateReq.flush({ id: 1, firstName: 'Sara', lastName: 'Ali', phone: '01111111111', email: null, year: 'SEC_2' });
    expect((await updatePending).year).toBe('SEC_2');

    const listEnrollmentsPending = service.listEnrollments();
    const listEnrollmentsReq = http.expectOne('/api/v1/admin/enrollments');
    expect(listEnrollmentsReq.request.method).toBe('GET');
    listEnrollmentsReq.flush([]);
    await listEnrollmentsPending;

    const createEnrollmentPending = service.createEnrollment({ studentId: 1, courseId: 'c1' });
    const createEnrollmentReq = http.expectOne('/api/v1/admin/enrollments');
    expect(createEnrollmentReq.request.method).toBe('POST');
    expect(createEnrollmentReq.request.body).toEqual({ studentId: 1, courseId: 'c1' });
    createEnrollmentReq.flush({
      id: 7,
      studentId: 1,
      studentName: 'Sara Ali',
      studentPhone: '01111111111',
      studentYear: 'SEC_2',
      courseId: 'c1',
      courseName: 'Algebra',
      courseGrade: 'SEC_1',
      enrolledAt: '2026-12-16T12:00:00',
    });
    expect((await createEnrollmentPending).id).toBe(7);

    const deleteEnrollmentPending = service.deleteEnrollment(7);
    const deleteEnrollmentReq = http.expectOne('/api/v1/admin/enrollments/7');
    expect(deleteEnrollmentReq.request.method).toBe('DELETE');
    deleteEnrollmentReq.flush(null);
    await deleteEnrollmentPending;

    const approvePending = service.approveTeacher(4);
    const approveReq = http.expectOne('/api/v1/admin/teachers/4/approve');
    expect(approveReq.request.method).toBe('POST');
    approveReq.flush({ teacherId: 4, status: 'APPROVED', reviewedAt: '2026-12-16T12:00:00', message: 'Approved' });
    await approvePending;

    const rejectPending = service.rejectTeacher(5);
    const rejectReq = http.expectOne('/api/v1/admin/teachers/5/reject');
    expect(rejectReq.request.method).toBe('POST');
    rejectReq.flush({ teacherId: 5, status: 'REJECTED', reviewedAt: '2026-12-16T12:00:00', message: 'Rejected' });
    await rejectPending;

    const deleteStudentPending = service.deleteStudent(1);
    const deleteStudentReq = http.expectOne('/api/v1/admin/students/1');
    expect(deleteStudentReq.request.method).toBe('DELETE');
    deleteStudentReq.flush(null);
    await deleteStudentPending;
  });

});
