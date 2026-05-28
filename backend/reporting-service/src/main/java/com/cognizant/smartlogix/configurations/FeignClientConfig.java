package com.cognizant.smartlogix.configurations;


import feign.RequestInterceptor;
import feign.RequestTemplate;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Configuration
public class FeignClientConfig implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            HttpServletRequest request = attributes.getRequest();
            // Forward Authorization header (kept for compatibility)
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null) template.header("Authorization", authHeader);
            // Forward gateway-injected identity headers so downstream services
            // can authenticate via HeaderAuthFilter without re-parsing the JWT
            String authUser = request.getHeader("X-Auth-User");
            String authRole = request.getHeader("X-Auth-Role");
            if (authUser != null) template.header("X-Auth-User", authUser);
            if (authRole != null) template.header("X-Auth-Role", authRole);
        }
    }
}