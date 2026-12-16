export interface AdminTeacher {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  subject?: string;
  createdAt: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}
