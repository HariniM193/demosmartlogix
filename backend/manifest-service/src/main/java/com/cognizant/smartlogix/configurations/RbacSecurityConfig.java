package com.cognizant.smartlogix.configurations;

import com.cognizant.smartlogix.security.UniversalRoleInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class RbacSecurityConfig implements WebMvcConfigurer {

    @Bean
    public UniversalRoleInterceptor universalRoleInterceptor() {
        return new UniversalRoleInterceptor();
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(universalRoleInterceptor())
                .addPathPatterns("/api/**")
                .excludePathPatterns(
                        "/api/auth/**",      // Essential to allow login/token generation
                        "/swagger-ui/**",    // Documentation paths
                        "/swagger-ui.html",
                        "/v3/api-docs/**"
                );
    }
}