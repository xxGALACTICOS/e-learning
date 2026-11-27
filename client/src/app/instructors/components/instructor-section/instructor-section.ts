import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, viewChild } from '@angular/core';
import { register } from 'swiper/element/bundle';
import { RouterLink } from '@angular/router';

register();

interface SwiperElement extends HTMLElement {
  swiper: {
    slideNext: () => void;
    slidePrev: () => void;
  };
}

@Component({
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  selector: 'app-instructor-section',
  templateUrl: './instructor-section.html',
})
export class InstructorSection {
  private readonly instructorSwiper = viewChild<ElementRef<SwiperElement>>('instructorSwiper');

  readonly instructors = [
    {
      username: 'dr-maya-hassan',
      name: 'Dr. Maya Hassan',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=720&q=85',
    },
    {
      username: 'omar-khalil',
      name: 'Omar Khalil',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=720&q=85',
    },
    {
      username: 'lina-youssef',
      name: 'Lina Youssef',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=720&q=85',
    },
    {
      username: 'adam-nassar',
      name: 'Adam Nassar',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    },
    {
      username: 'sara-mansour',
      name: 'Sara Mansour',
      image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=720&q=85',
    },
    {
      username: 'karim-adel',
      name: 'Karim Adel',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=720&q=85',
    }, {
      username: 'adssasam-nassar',
      name: 'Adssasam Nassar',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=720&q=85',
    },
  ];

  showPrevious(): void {
    this.instructorSwiper()?.nativeElement.swiper.slidePrev();
  }

  showNext(): void {
    this.instructorSwiper()?.nativeElement.swiper.slideNext();
  }
}
