import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CourseService } from '../../courses/services/course.service';
import { AccessCodeService } from '../services/access-code.service';

export const lectureAccessGuard: CanActivateFn = (route) => {
  const courseService = inject(CourseService);
  const accessCodes = inject(AccessCodeService);
  const router = inject(Router);

  const courseId = route.paramMap.get('courseID') ?? '';
  const lectureId = route.paramMap.get('lec_id') ?? '';
  const course = courseService.getCourseById(courseId);
  const lecture = course?.sections
    .flatMap((section) => section.lectures)
    .find((item) => item.id === lectureId);

  if (!course || !lecture) {
    return true;
  }

  if (course.isPurchased || !lecture.price || accessCodes.isUnlocked(lecture.id)) {
    return true;
  }

  return router.createUrlTree(['/course', courseId]);
};
