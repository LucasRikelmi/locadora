FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q dependency:go-offline
COPY src src
RUN ./mvnw -q package -DskipTests

# Noble, e não Alpine: a imagem Alpine do Java 17 não existe para Arm, a máquina da nuvem.
FROM eclipse-temurin:17-jre-noble
RUN useradd --system --uid 1001 locadora
USER 1001
COPY --from=build /app/target/*.jar /app.jar
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=60s \
  CMD curl -fs http://localhost:8080/actuator/health || exit 1
# Ajustado para dividir uma máquina de 1 GB. Com muitos dados, o primeiro limite a subir é o Xmx.
ENV MALLOC_ARENA_MAX=2
ENTRYPOINT ["java", "-XX:+UseSerialGC", "-Xmx96m", "-Xss512k", "-XX:TieredStopAtLevel=1", "-jar", "/app.jar"]
