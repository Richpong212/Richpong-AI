# Richpong AI — System Architecture

## Architecture principles

- Provider-independent application contracts.
- Explicit dependency injection.
- Separation of HTTP transport and inference logic.
- Stable public model identifiers.
- Replaceable inference engines.
- Container-first infrastructure.
- Runtime validation at external boundaries.
- Cancellation propagation across application layers.
- Automated testing without external inference dependencies.
- Incremental development without premature distribution.

## Current architecture

```mermaid
flowchart TD
    Client[Client Applications]

    subgraph API[HTTP Application]
        Native[Native API]
        OpenAI[OpenAI Compatibility Layer]
        Validation[Request Validation]
    end

    subgraph Core[Inference Core]
        Service[Inference Service]
        Models[Model Registry]
        Providers[Provider Registry]
        Contract[ModelProvider Interface]
    end

    subgraph Engines[Inference Plane]
        Ollama[Ollama Provider]
        Runtime[Ollama Runtime]
        Storage[(Persistent Model Storage)]
    end

    Client --> Native
    Client --> OpenAI
    Native --> Validation
    OpenAI --> Validation
    Validation --> Service
    Service --> Models
    Service --> Providers
    Providers --> Contract
    Contract --> Ollama
    Ollama --> Runtime
    Runtime --> Storage
```

## Workspace responsibilities

### apps/api

HTTP application and composition root.

Responsible for:

- Fastify server lifecycle.
- Environment configuration.
- HTTP request validation.
- Native API routes.
- OpenAI-compatible routes.
- SSE response encoding.
- HTTP error translation.
- Health endpoints.

### packages/inference

Provider-independent inference coordination.

Responsible for:

- Provider registration.
- Public model registration.
- Model routing.
- Administrative model discovery.
- Streaming and non-streaming coordination.

### packages/model-provider

Inference engine abstraction.

Responsible for:

- Shared model and inference contracts.
- Normalized provider errors.
- Request deadlines and cancellation.
- Provider-specific request mapping.
- Provider response validation.
- NDJSON stream parsing.
- Ollama integration.

## Model routing

Consumers request a stable public model identifier.

Current configuration:

    richpong-chat -> ollama -> qwen3:8b

Changing the underlying model does not require changing
the public model identifier.

## Streaming data flow

    Ollama NDJSON
        -> Provider response validation
        -> Normalized inference events
        -> Inference service
        -> OpenAI-compatible SSE
        -> Client application

The compatibility layer emits a successful DONE marker
only after receiving a completion event.

## Infrastructure

Docker Compose currently manages:

- Richpong AI API container.
- Ollama inference container.
- Internal inference network.
- Persistent model storage.

The API communicates with Ollama through Docker service discovery.

Both host ports are bound to the loopback interface.

## Architectural decisions

### ADR-001: Modular monorepo

Use a TypeScript monorepo with explicit package boundaries
instead of independently deployed microservices.

### ADR-002: Provider abstraction

Keep inference engine implementation details outside
application and agent logic.

### ADR-003: OpenAI compatibility at the boundary

Translate OpenAI-compatible requests and responses at
the HTTP layer rather than adopting external contracts
throughout the system.

### ADR-004: Explicit model routing

Use deterministic, configured model routes before
introducing dynamic scheduling or automatic fallback.

### ADR-005: Container-first infrastructure

Package the API and inference engine as independent
containers with persistent model storage.

## Known limitations

- Single Ollama provider instance.
- In-memory provider and model registries.
- No authentication or tenant isolation.
- No distributed scheduling or inference queues.
- No production GPU deployment.
- Limited OpenAI protocol coverage.
- Readiness checks model availability, not generation.
- Real network cancellation and load testing remain outstanding.
- Ollama image version is not yet pinned.

