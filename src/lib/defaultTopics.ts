export interface DefaultTopicSeed {
  title: string;
  chapters: Array<{
    title: string;
    subheadings: string[];
  }>;
}

export const JAVA_BACKEND_ROADMAP_TOPIC: DefaultTopicSeed = {
  title: "Java Backend Engineering",
  chapters: [
    {
      title: "Phase 1: Java Fundamentals",
      subheadings: [
        "Core OOP",
        "Collections",
        "HashMap internals",
        "Java 8+ functional & modern features",
        "Exceptions",
        "Multithreading",
        "Concurrency utilities",
        "CompletableFuture",
        "JVM/GC tuning",
      ],
    },
    {
      title: "Phase 2: Spring Boot and REST API Development",
      subheadings: [
        "Spring Core IoC/DI",
        "Bean Lifecycle",
        "Spring Boot Auto-Configuration",
        "REST APIs",
        "Global Exception Handling",
        "Spring Security + JWT",
        "JPA/Hibernate, Transactions",
        "HikariCP",
      ],
    },
    {
      title: "Phase 3: Databases and Caching",
      subheadings: [
        "SQL optimization & EXPLAIN",
        "PostgreSQL MVCC & locks",
        "Database design & normalization",
        "Redis caching patterns",
        "Stampede/Penetration/Avalanche defense",
        "MongoDB",
        "Elasticsearch",
      ],
    },
    {
      title: "Phase 4: Microservices Architecture",
      subheadings: [
        "Monolith vs Microservices",
        "API Gateway & Service Discovery",
        "OpenFeign & WebClient",
        "Sync vs Async",
        "Resilience4j",
        "Saga Pattern",
        "Idempotency",
        "Distributed Locking",
      ],
    },
    {
      title: "Phase 5: Kafka and Event-Driven Architecture",
      subheadings: [
        "Kafka broker/partition architecture",
        "Consumer groups & offsets",
        "Producer/Consumer ACKs",
        "Retries & Dead Letter Topics",
        "Ordering",
        "Delivery semantics",
        "Transactional Outbox",
      ],
    },
    {
      title: "Phase 6: Production Engineering",
      subheadings: [
        "Structured Logging & MDC",
        "Distributed Tracing (TraceId/SpanId)",
        "Prometheus & Grafana Metrics",
        "Observability",
        "P95/P99 Latency",
        "API Optimization",
        "RCA",
        "Production Failures",
      ],
    },
    {
      title: "Phase 7: Deployment and Infrastructure",
      subheadings: [
        "Docker containerization",
        "Kubernetes orchestration & probes",
        "AWS backend services",
        "CI/CD & zero-downtime DB migrations",
        "Horizontal vs Vertical scaling",
        "Load Balancing / HA",
      ],
    },
    {
      title: "Phase 8: System Design and Interview Scenarios",
      subheadings: [
        "Capacity estimation",
        "SOLID & Design Patterns (LLD)",
        "HLD framework",
        "Order Management",
        "Payment System",
        "Inventory System",
        "10,000 Concurrent Orders",
        "Debugging a Slow API",
      ],
    },
  ],
};
