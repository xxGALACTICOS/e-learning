package e_learning.demo.auth;
import e_learning.demo.user.*;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.List;
@Component @RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
 private final JwtService jwtService;
 private final UserAccountRepository userRepository;
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain) throws ServletException,IOException {
  String header=request.getHeader("Authorization");
  if(header!=null && header.startsWith("Bearer ") && SecurityContextHolder.getContext().getAuthentication()==null){
   try {
    Long id=jwtService.extractUserId(header.substring(7));
    userRepository.findByIdAndDeletedAtIsNull(id).ifPresent(user -> {
     // Existing student controllers consume the phone principal.
     String principal=user.getRole()==Role.STUDENT ? user.getPhone() : user.getId().toString();
     if(principal==null) return;
     var auth=new UsernamePasswordAuthenticationToken(principal,null,List.of(new SimpleGrantedAuthority("ROLE_"+user.getRole().name())));
     auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
     SecurityContextHolder.getContext().setAuthentication(auth);
    });
   } catch(JwtException | IllegalArgumentException e){SecurityContextHolder.clearContext();}
  }
  chain.doFilter(request,response);
 }
}