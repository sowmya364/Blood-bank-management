FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml ./
COPY src ./src
RUN mvn -B -q -DskipTests package

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /src/target/bloodbank-1.0.0.jar app.jar
ENV PORT=80
EXPOSE 80
CMD ["sh", "-c", "exec java -jar app.jar --server.port=${PORT:-80}"]
