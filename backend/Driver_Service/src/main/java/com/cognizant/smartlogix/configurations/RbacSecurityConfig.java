package com.cognizant.smartlogix.configurations;

import com.cognizant.smartlogix.security.UniversalRoleInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Security configuration for Driver Service.
 * Registers RBAC interceptor for role-based access control.
 */
@Configuration
public class RbacSecurityConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new UniversalRoleInterceptor())
                .addPathPatterns("/api/**")
                .excludePathPatterns(
                        "/api/v1/driver/exceptions/reasons",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**"
                );
    }
}
