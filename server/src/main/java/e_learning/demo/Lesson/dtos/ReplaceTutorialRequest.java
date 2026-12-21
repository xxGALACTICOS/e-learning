package e_learning.demo.Lesson.dtos;

import jakarta.validation.constraints.NotBlank;

public record ReplaceTutorialRequest(@NotBlank String url) {}
