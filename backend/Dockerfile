# Spring Boot API image.
#
# Hosts that support Java natively are the exception; a container is the portable
# way to run this backend on Render, Fly.io, a VPS, or anywhere else. The build is
# split in two stages so the final image ships no Maven, no source, and no JDK.

# --- build ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build

# Dependencies first: this layer is cached until pom.xml changes.
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q clean package -DskipTests

# --- run ---
FROM eclipse-temurin:21-jre
WORKDIR /app

# Run as a non-root user: the process never needs to write to disk (images live
# in PostgreSQL), so nothing in the container requires root.
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build /build/target/*.jar app.jar
USER app

# Overridden by most hosts (Render, Fly, Cloud Run) through their PORT variable.
ENV PORT=8080
EXPOSE 8080

# A free 512 MB instance leaves the JVM little room, so cap the heap relative to
# the container limit instead of relying on the JVM's host-based defaults.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-jar", "app.jar"]
