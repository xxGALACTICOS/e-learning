import { Component } from '@angular/core';
import { Hero } from '../../components/homeComponents/hero/hero';
import { InstructorSection } from '../../components/homeComponents/instructor-section/instructor-section';

@Component({
  imports: [Hero, InstructorSection],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home { }
