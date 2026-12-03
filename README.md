# Healthcare Microservices

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/SpringBoot-3.x-brightgreen)
![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Overview

Healthcare Microservices is a Spring Boot–based project that demonstrates a real-world healthcare workflow using microservices architecture.

This project currently includes:

- Patient Service – Manages patient details
- Appointment Service – Handles appointment booking
- REST-based inter-service communication
- Layered architecture (Controller → Service → Repository)

## System Components

- **Client** → communicates with Appointment Service
- **Appointment Service** → depends on:
  - Patient Service (via REST)
  - Appointment Database
- **Patient Service** → depends on Patient Database

  
## Technology Stack

 - Java 17
 - Spring Boot
 - Spring Web
 - Spring Data JPA
 - Maven
 - H2 / PostgreSQL
 - REST APIs

## Microservice Concepts Implemented

 - Service-to-service communication using REST
 - Domain-driven service separation
 - Independent databases per service
 - Layered architecture
 - Loose coupling between services

## Frontend — `patient-ui/` (Angular 21)

Patient registration UI (Aadhaar, +91 mobile, PIN code) with JWT login and role-based screens
(Receptionist → register; Doctor → list/view; Admin → all + Aadhaar search).
See [patient-ui/README.md](patient-ui/README.md) for setup, structure and design decisions.

```powershell
cd patient-ui; npm install; npm start   # http://localhost:4200 (proxies /api -> :8080)
```

## Future Enhancements

 - OpenFeign Client
 - Eureka Service Discovery
 - API Gateway
 - Resilience4j (Circuit Breaker)
 - Docker & Docker Compose
 - Kafka (Event-driven communication)
 - JWT Authentication
 - Centralized Logging & Monitoring
