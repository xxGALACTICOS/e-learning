package e_learning.demo.Course.sections.dto;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record UpdateSectionRequest(@Size(max = 160) String name, @Positive Integer position) {}
