package e_learning.demo.Course.sections.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateSectionRequest(@NotBlank @Size(max = 160) String name, @NotNull @Positive Integer position) {}
