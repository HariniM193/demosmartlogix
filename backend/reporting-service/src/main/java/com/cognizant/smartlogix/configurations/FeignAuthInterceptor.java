package com.cognizant.smartlogix.configurations;

import feign.RequestInterceptor;
import feign.RequestTemplate;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Forwards the X-Auth-User and X-Auth-Role headers from the incoming HTTP request
 * into every outbound Feign call. Without this, service-to-service calls arrive at
 * downstream services with no auth headers and are rejected with 401/403.
 */
@Configuration
public class FeignAuthInterceptor {

    @Bean
    public RequestInterceptor propagateAuthHeaders() {
        return (RequestTemplate template) -> {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs == null) return;

            HttpServletRequest request = attrs.getRequest();

            String authUser = request.getHeader("X-Auth-User");
            String authRole = request.getHeader("X-Auth-Role");

            if (authUser != null && !authUser.isBlank()) {
                template.header("X-Auth-User", authUser);
            }
            if (authRole != null && !authRole.isBlank()) {
                template.header("X-Auth-Role", authRole);
            }
        };
    }
}
