import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CourseCard } from '../../../courses/components/course-card/course-card';

@Component({
  imports: [CourseCard],
  selector: 'app-instructor-page',
  styleUrl: './instructor-page.css',
  templateUrl: './instructor-page.html',
})
export class InstructorPage {
  readonly username = inject(ActivatedRoute).snapshot.paramMap.get('username');

  readonly instructors = [
    {
      username: 'dr-maya-hassan',
      name: 'Dr. Maya Hassan',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85',
      bio: 'A passionate educator specializing in mathematics and science, with a proven ability to make complex concepts clear and engaging.',
    },
    {
      username: 'omar-khalil',
      name: 'Omar Khalil',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=720&q=85',
      bio: 'An experienced science instructor dedicated to helping students build strong foundations and confidence in physics.',
    },
    {
      username: 'lina-youssef',
      name: 'Lina Youssef',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=720&q=85',
      bio: 'An enthusiastic language teacher who creates practical, interactive lessons that help every student communicate with confidence.',
    },
    {
      username: 'adam-nassar',
      name: 'Adam Nassar',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
      bio: 'A skilled secondary-school instructor focused on clear explanations, consistent practice, and measurable progress.',
    },
    {
      username: 'sara-mansour',
      name: 'Sara Mansour',
      image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=720&q=85',
      bio: 'A dedicated teacher with a student-centered approach who inspires curiosity and supports independent learning.',
    },
    {
      username: 'karim-adel',
      name: 'Karim Adel',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=720&q=85',
      bio: 'An experienced instructor committed to simplifying difficult topics and preparing students for academic success.',
    },
    {
      username: 'adssasam-nassar',
      name: 'Adssasam Nassar',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
      bio: 'A committed educator who combines structured teaching with engaging examples and personalized support.',
    },
  ];

  readonly instructor = this.instructors.find((item) => item.username === this.username) ?? {
    name: this.username?.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') ?? 'Instructor',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85',
    bio: 'An experienced instructor committed to creating clear, engaging lessons and helping students achieve their goals.',
  };

  readonly courses = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=85',
      title: 'Mathematics',
      instructor: 'Ahmed Mohamed',
      year: '3rd Secondary',
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=800&q=85',
      title: 'Physics',
      instructor: 'Mohamed Ali',
      year: '2nd Secondary',
    },
    {
      id: 3,
      image: 'https://files.eduact.me/classrooms/blob1787821341608.webp',
      title: '(Online) English - Eazy Englizy',
      instructor: 'Mr Ibrahim Farid',
      year: '3rd Secondary',
    },
    {
      id: 4,
      image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
      title: 'Chemistry',
      instructor: 'Sara Hassan',
      year: '1st Secondary',
    },
    {
      id: 5,
      image: 'https://files.eduact.me/classrooms/blob1788445697133.webp',
      title: 'Chemistry',
      instructor: 'Sara Hassan',
      year: '1st Secondary',
    },
  ];

  readonly instructorDetails = [
    {
      title: 'Educational Types',
      badges: ['Egyptian Baccalaureate', 'Thanaweya Amma'],
    },
    {
      title: 'Academic Years',
      badges: ['First Secondary', 'Second Secondary', 'Third Secondary'],
    },
    {
      title: 'Languages',
      badges: ['Arabic', 'English', 'French'],
    },
    {
      title: 'Sections',
      badges: ['Mathematics', 'Physics', 'Chemistry'],
    },
  ];
}
