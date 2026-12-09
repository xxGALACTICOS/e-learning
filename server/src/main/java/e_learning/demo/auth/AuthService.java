package e_learning.demo.auth;

import e_learning.demo.auth.dto.*;
import e_learning.demo.student.Student;
import e_learning.demo.student.StudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final StudentService studentService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthResponse register(RegisterRequest request) {
        if (studentService.existsByPhone(request.getPhone())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "This phone number is already registered."
            );
        }

        Student student = new Student();
        student.setFirstName(request.getFirstName());
        student.setLastName(request.getLastName());
        student.setPhone(request.getPhone());
        student.setYear(request.getYear());
        student.setPassword(passwordEncoder.encode(request.getPassword()));

        Student savedStudent = studentService.createStudent(student);
        return buildAuthResponse(savedStudent);
    }

    public AuthResponse login(LoginRequest request) {
        Student student = studentService.findByPhone(request.getPhone())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid phone number or password."
            ));

        if (!passwordEncoder.matches(request.getPassword(), student.getPassword())) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid phone number or password."
            );
        }

        return buildAuthResponse(student);
    }

    private AuthResponse buildAuthResponse(Student student) {
        String token = jwtService.generateToken(student.getPhone());

        return new AuthResponse(
            token,
            student.getId(),
            student.getFirstName(),
            student.getLastName(),
            student.getPhone(),
            student.getYear()
        );
    }
}
