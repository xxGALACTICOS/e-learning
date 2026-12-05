import { Lecture } from '../../lectures/models/lecture.model';

export interface Section {
  id: string;
  title: string;
  lectures: Lecture[];
}
