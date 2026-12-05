import { Section } from './course-section.model';

export interface Course {
  id: string;
  image: string;
  title: string;
  instructor: string;
  year: string;
  description: string;
  subject: string;
  isPurchased?: boolean;
  sections: Section[];
}
