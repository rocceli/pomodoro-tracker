# Build ==========================================================================================
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /build

# Dependencies resolve in their own layer, so an ordinary source change does not re-download the
# world on every rebuild.
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src

# The tests are not run here. The integration tests want a Postgres container of their own, and a
# Docker build has no daemon to ask for one - so `mvn verify` stays a thing CI and developers run,
# and the image build stays a build.
RUN mvn -B -q clean package -DskipTests

# Run ============================================================================================
FROM eclipse-temurin:21-jre-alpine

# Not root: nothing in here needs to be, and the one that does not is the one to run.
RUN addgroup -S pomodoro && adduser -S pomodoro -G pomodoro

WORKDIR /app
COPY --from=build /build/target/*.jar app.jar
USER pomodoro

EXPOSE 8080

# Every value this needs - DB_URL, DB_PASSWORD, JWT_SECRET - comes from the environment, which is
# why there is no .env in the image.
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
