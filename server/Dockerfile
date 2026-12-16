FROM eclipse-temurin:27-jdk-alpine AS build

WORKDIR /app

RUN apk add --no-cache curl unzip

COPY .mvn .mvn
COPY mvnw ./mvnw
RUN chmod +x ./mvnw

COPY pom.xml ./
COPY src ./src
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:27-jre-alpine

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
