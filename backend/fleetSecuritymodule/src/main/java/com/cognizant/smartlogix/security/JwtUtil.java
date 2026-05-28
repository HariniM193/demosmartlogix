package com.cognizant.smartlogix.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

// Only active in auth-service (smartlogix.auth.enabled=true).
// Services no longer need JWT parsing — the gateway validates and forwards headers.
@Component
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private long expiration;

    // builds the signing key from your secret string
    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(
                secret.getBytes(StandardCharsets.UTF_8)
        );
    }

    // called at login — creates a token with username + role inside
    public String generateToken(String username, String role) {
        return Jwts.builder()
                .subject(username)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expiration))
                .signWith(getSigningKey())
                .compact();
    }

    // called by validate — returns true if token is real and not expired
    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // extracts the username stored inside the token
    public String extractUsername(String token) {
        return getClaims(token).getSubject();
    }

    // extracts the role stored inside the token
    public String extractRole(String token) {
        return getClaims(token).get("role", String.class);
    }

    // helper — parses and returns all data inside the token
    private Claims getClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}