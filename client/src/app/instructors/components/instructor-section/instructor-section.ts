import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, viewChild } from '@angular/core';
import { register } from 'swiper/element/bundle';
import { RouterLink } from '@angular/router';
import { INSTRUCTORS } from '../../../data/mock-data';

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

  readonly instructors = INSTRUCTORS;

  showPrevious(): void {
    this.instructorSwiper()?.nativeElement.swiper.slidePrev();
  }

  showNext(): void {
    this.instructorSwiper()?.nativeElement.swiper.slideNext();
  }
}
