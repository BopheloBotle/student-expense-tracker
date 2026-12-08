#!/bin/sh
set -e

if [ -n "$SPRING_DATASOURCE_URL" ]; then
  echo "SPRING_DATASOURCE_URL is set"
elif [ -n "$DATABASE_URL" ]; then
  echo "DATABASE_URL is set (will convert to JDBC in app startup)"
else
  echo "ERROR: Neither DATABASE_URL nor SPRING_DATASOURCE_URL is set."
  echo "In Render: open this Web Service → Environment → Add from Database"
  echo "(or paste the Postgres Internal Database URL as DATABASE_URL), then redeploy."
  exit 1
fi

exec java -jar /app/app.jar
