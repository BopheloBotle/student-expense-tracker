package com.student.expensetracker.config;

import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Converts Render/Heroku {@code DATABASE_URL} ({@code postgres(ql)://...}) into Spring JDBC settings.
 */
public final class DatabaseUrlSupport {

    private DatabaseUrlSupport() {}

    /**
     * Applies {@code DATABASE_URL} to system properties before Spring Boot starts.
     * Returns true when datasource settings were applied from {@code DATABASE_URL}.
     */
    public static boolean applyFromEnv() {
        if (hasText(System.getenv("SPRING_DATASOURCE_URL"))
                || hasText(System.getProperty("spring.datasource.url"))) {
            return false;
        }

        String databaseUrl = System.getenv("DATABASE_URL");
        if (!hasText(databaseUrl)) {
            return false;
        }

        try {
            Map<String, String> props = toSpringDatasourceProps(databaseUrl.trim());
            props.forEach(System::setProperty);
            // Also expose under SPRING_* names some hosts/tools expect
            System.setProperty("SPRING_DATASOURCE_URL", props.get("spring.datasource.url"));
            System.setProperty("SPRING_DATASOURCE_USERNAME", props.get("spring.datasource.username"));
            System.setProperty("SPRING_DATASOURCE_PASSWORD", props.get("spring.datasource.password"));
            String host = URI.create(props.get("spring.datasource.url").substring("jdbc:".length())).getHost();
            System.out.println("Configured datasource from DATABASE_URL (host=" + host + ")");
            return true;
        } catch (URISyntaxException | IllegalArgumentException ex) {
            throw new IllegalStateException("Invalid DATABASE_URL: " + ex.getMessage(), ex);
        }
    }

    public static Map<String, String> toSpringDatasourceProps(String databaseUrl) throws URISyntaxException {
        String normalized = databaseUrl;
        if (normalized.startsWith("postgres://")) {
            normalized = "postgresql://" + normalized.substring("postgres://".length());
        }
        if (!normalized.startsWith("postgresql://")) {
            throw new IllegalArgumentException("Expected postgresql:// or postgres:// URL");
        }

        URI uri = new URI(normalized);
        String userInfo = uri.getUserInfo();
        if (userInfo == null || userInfo.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL must include username and password");
        }

        int colon = userInfo.indexOf(':');
        String username = colon >= 0 ? userInfo.substring(0, colon) : userInfo;
        String password = colon >= 0 ? userInfo.substring(colon + 1) : "";
        username = URLDecoder.decode(username, StandardCharsets.UTF_8);
        password = URLDecoder.decode(password, StandardCharsets.UTF_8);

        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL missing host");
        }
        int port = uri.getPort() > 0 ? uri.getPort() : 5432;
        String path = uri.getPath() == null ? "" : uri.getPath();
        String database = path.startsWith("/") ? path.substring(1) : path;
        if (database.contains("/")) {
            database = database.substring(0, database.indexOf('/'));
        }
        if (database.isBlank()) {
            throw new IllegalArgumentException("DATABASE_URL missing database name");
        }

        String query = uri.getQuery();
        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://")
                .append(host)
                .append(':')
                .append(port)
                .append('/')
                .append(database);
        if (query != null && !query.isBlank()) {
            jdbc.append('?').append(query);
            if (!query.contains("sslmode=")) {
                // prefer works on Render private network and external SSL endpoints
                jdbc.append("&sslmode=prefer");
            }
        } else {
            jdbc.append("?sslmode=prefer");
        }

        Map<String, String> props = new LinkedHashMap<>();
        props.put("spring.datasource.url", jdbc.toString());
        props.put("spring.datasource.username", username);
        props.put("spring.datasource.password", password);
        return props;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
