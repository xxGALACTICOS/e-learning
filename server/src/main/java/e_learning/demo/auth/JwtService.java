package e_learning.demo.auth;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.io.Decoders;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.util.Date;
@Service
public class JwtService {
 @Value("${jwt.secret}") private String secretKey;
 @Value("${jwt.expiration_ms}") private long expiration;
 private SecretKey getSigningKey(){return Keys.hmacShaKeyFor(Decoders.BASE64.decode(secretKey));}
 public String generateToken(Long userId){
  return Jwts.builder().subject(userId.toString()).issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+expiration)).signWith(getSigningKey()).compact();
 }
 public Long extractUserId(String token){
  return Long.valueOf(Jwts.parser().verifyWith(getSigningKey()).build().parseSignedClaims(token).getPayload().getSubject());
 }
}