package e_learning.demo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import e_learning.demo.user.Role;

public record AuthenticatedUser(Long id, String phone, Role role) {

    public void requireAnyRole(Role... allowed) {
        if (role == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        for (Role r : allowed) {
            if (r == role) {
                return;
            }
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
}
