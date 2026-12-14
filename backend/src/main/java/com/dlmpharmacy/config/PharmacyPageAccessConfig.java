package com.dlmpharmacy.config;

import com.dlmpharmacy.core.PharmacyPageAccessInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class PharmacyPageAccessConfig implements WebMvcConfigurer {
    private final PharmacyPageAccessInterceptor pageAccess;
    public PharmacyPageAccessConfig(PharmacyPageAccessInterceptor pageAccess) { this.pageAccess = pageAccess; }
    @Override public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(pageAccess).addPathPatterns("/api/v1/pharmacy/**");
    }
}
