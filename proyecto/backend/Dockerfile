# Backend ASTUTODN para Railway (o cualquier servidor con Docker)
# 1) Compila con Maven  2) Corre solo el .jar sobre Java 21 liviano

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Catálogo de ejemplo (solo se carga si SEED_ENABLED=true y la base está vacía)
COPY seed ./seed
# Memoria acotada para que el consumo (y la factura) sea bajo y estable
ENV JAVA_TOOL_OPTIONS="-Xms256m -Xmx400m -XX:MaxMetaspaceSize=160m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Duser.timezone=America/Argentina/Buenos_Aires"
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
