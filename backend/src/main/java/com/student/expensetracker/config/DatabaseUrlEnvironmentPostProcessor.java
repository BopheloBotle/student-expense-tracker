package com.student.expensetracker.config;

import java.net.URISyntaxException;
import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Backup path for {@link DatabaseUrlSupport} when Spring Boot loads the environment
 * without going through {@code main} system properties (tests, alternate launchers).
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    private static final String PROPERTY_SOURCE = "databaseUrlConverter";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (hasText(environment.getProperty("SPRING_DATASOURCE_URL"))
                || hasText(System.getProperty("spring.datasource.url"))) {
            return;
        }

        String databaseUrl = environment.getProperty("DATABASE_URL");
        if (!hasText(databaseUrl)) {
            databaseUrl = System.getenv("DATABASE_URL");
        }
        if (!hasText(databaseUrl)) {
            return;
        }

        try {
            Map<String, String> converted = DatabaseUrlSupport.toSpringDatasourceProps(databaseUrl.trim());
            environment.getPropertySources()
                    .addFirst(new MapPropertySource(PROPERTY_SOURCE, new HashMap<>(converted)));
        } catch (URISyntaxException | IllegalArgumentException ex) {
            throw new IllegalStateException("Invalid DATABASE_URL: " + ex.getMessage(), ex);
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
