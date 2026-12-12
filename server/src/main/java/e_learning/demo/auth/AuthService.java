package e_learning.demo.auth;
import e_learning.demo.auth.dto.*;
import e_learning.demo.student.*;
import e_learning.demo.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@Service @RequiredArgsConstructor
public class AuthService {
 private final StudentService studentService;
 private final UserAccountRepository userRepository;
 private final PasswordEncoder passwordEncoder;
 private final JwtService jwtService;
 @Transactional
 public AuthResponse register(RegisterRequest request) {
  if(userRepository.existsByPhone(request.getPhone()))
   throw new ResponseStatusException(HttpStatus.CONFLICT,"This phone number is already registered.");
  UserAccount user=new UserAccount();
  user.setUsername(request.getPhone());
  user.setFirstName(request.getFirstName());
  user.setLastName(request.getLastName());
  user.setPhone(request.getPhone());
  user.setPassword(passwordEncoder.encode(request.getPassword()));
  user.setRole(Role.STUDENT);
  Student student=new Student();
  student.setUserAccount(user);
  student.setYear(request.getYear());
  Student saved=studentService.createStudent(student);
  return response(user,saved);
 }
 @Transactional(readOnly=true)
 public AuthResponse login(LoginRequest request) {
  String identifier=request.getIdentifier().trim();
  UserAccount user=(identifier.contains("@") ? userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(identifier) : userRepository.findByPhoneAndDeletedAtIsNull(identifier))
   .orElseThrow(this::invalidCredentials);
  if(!passwordEncoder.matches(request.getPassword(),user.getPassword())) throw invalidCredentials();
  Student student=user.getRole()==Role.STUDENT ? studentService.findByPhone(user.getPhone()).orElseThrow(this::invalidCredentials) : null;
  return response(user,student);
 }
 private ResponseStatusException invalidCredentials(){return new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid email, phone or password.");}
 private AuthResponse response(UserAccount user,Student student){
  return new AuthResponse(jwtService.generateToken(user.getId()),student==null?user.getId():student.getId(),user.getFirstName(),user.getLastName(),user.getPhone(),student==null?null:student.getYear(),user.getRole());
 }
}