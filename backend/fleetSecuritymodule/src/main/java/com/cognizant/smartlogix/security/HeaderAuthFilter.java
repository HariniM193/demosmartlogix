package com.cognizant.smartlogix.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Lightweight filter for microservices behind the API Gateway.
 *
 * The gateway already validates the JWT and forwards the user's identity
 * as trusted headers (X-Auth-User, X-Auth-Role).
 * This filter simply reads those headers and populates the SecurityContext —
 * no JWT parsing or crypto work needed in the service itself.
 */
@Component
public class HeaderAuthFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain)
            throws ServletException, IOException {

        String username = request.getHeader("X-Auth-User");
        String role     = request.getHeader("X-Auth-Role");

        // Only set authentication if both headers are present and non-empty
        // (requests without these headers are unauthenticated — Spring Security
        //  will reject them if the endpoint requires authentication)
        if (username != null && !username.isBlank()
                && role != null && !role.isBlank()) {

            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(
                            username,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + role))
                    );

            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        chain.doFilter(request, response);
    }
}
