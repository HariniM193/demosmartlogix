package com.cognizant.smartlogix.configurations;

import com.cognizant.smartlogix.security.HeaderAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity // REQUIRED: Enables @PreAuthorize used in your Controllers
@RequiredArgsConstructor
public class LocalSecurityConfig {

    private final HeaderAuthFilter headerAuthFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authorizeHttpRequests(auth -> auth
                        // 1. Public Auth and Health endpoints
                        .requestMatchers("/api/auth/**", "/actuator/**").permitAll()

                        // 2. FIX: Use AntPathRequestMatcher for patterns with middle wildcards
                        // This fixes the PatternParseException for Feign Client existence checks
                        .requestMatchers(new AntPathRequestMatcher("/**/exists/**")).permitAll()

                        // 3. Permit the error path explicitly to prevent recursive security crashes
                        .requestMatchers("/error").permitAll()

                        // 4. Secure all Controller paths
                        // Note: We include both prefixes used in your RequestMappings
                        .requestMatchers("/api/**").authenticated()
                        .requestMatchers("/pricingrule-service/api/**").authenticated()

                        // 5. Global fallback
                        .anyRequest().authenticated()
                )
                // Filter must be added before UsernamePasswordAuthenticationFilter
                .addFilterBefore(headerAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}