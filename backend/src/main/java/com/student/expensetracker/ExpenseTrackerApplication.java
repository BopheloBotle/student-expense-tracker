package com.student.expensetracker;

import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import com.student.expensetracker.config.DatabaseUrlSupport;

@SpringBootApplication
public class ExpenseTrackerApplication {

	public static void main(String[] args) {
		boolean fromDatabaseUrl = DatabaseUrlSupport.applyFromEnv();
		boolean hasJdbc = hasText(System.getenv("SPRING_DATASOURCE_URL"))
				|| hasText(System.getProperty("spring.datasource.url"));

		if (!hasJdbc && isRender()) {
			throw new IllegalStateException(
					"DATABASE_URL / SPRING_DATASOURCE_URL is missing on Render. "
							+ "Open the Web Service → Environment → link your Postgres "
							+ "(Internal Database URL as DATABASE_URL), then redeploy.");
		}

		if (!fromDatabaseUrl && !hasJdbc) {
			System.err.println(
					"WARNING: No datasource URL configured. "
							+ "Use docker-compose, set SPRING_DATASOURCE_URL, "
							+ "or run with SPRING_PROFILES_ACTIVE=local.");
		}

		SpringApplication app = new SpringApplication(ExpenseTrackerApplication.class);
		if (fromDatabaseUrl) {
			Map<String, Object> defaults = new HashMap<>();
			defaults.put("spring.datasource.url", System.getProperty("spring.datasource.url"));
			defaults.put("spring.datasource.username", System.getProperty("spring.datasource.username"));
			defaults.put("spring.datasource.password", System.getProperty("spring.datasource.password"));
			app.setDefaultProperties(defaults);
		}
		app.run(args);
	}

	private static boolean isRender() {
		return hasText(System.getenv("RENDER"))
				|| hasText(System.getenv("RENDER_SERVICE_ID"));
	}

	private static boolean hasText(String value) {
		return value != null && !value.isBlank();
	}
}
