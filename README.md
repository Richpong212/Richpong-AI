# Richpong AI

**Independent AI infrastructure. Self-hosted intelligence.
Extensible AI agents.**

Richpong AI is a self-hosted AI infrastructure platform designed
to serve open-weight language models, expose production-grade
AI APIs, and build intelligent agents with reusable skills.

The project brings together AI inference engineering,
software engineering, agent engineering, and infrastructure
engineering into a unified platform.

> Project status: Active development.
> Current milestone: M01 — Development Environment.

---

## Why Richpong AI?

Building AI-powered applications often means depending on
external providers for inference, model availability, pricing,
data handling, and agent capabilities.

Richpong AI explores a different approach: owning the
infrastructure that delivers intelligence.

Our goal is to build a platform where developers can:

- Host and serve open-weight AI models.
- Access models through a unified API.
- Control inference infrastructure and resource allocation.
- Build intelligent agents with specialized capabilities.
- Extend agents through reusable and versioned skills.
- Manage application data and execution environments.
- Measure, optimize, and scale AI workloads independently.

We are not training a foundation model from scratch.

We are engineering the systems that make existing AI models
accessible, reliable, extensible, and useful in production.

## What We Are Building

Richpong AI consists of four major engineering areas.

### 1. AI Inference Engineering

The foundation responsible for loading, serving, evaluating,
and optimizing open-weight AI models.

Planned capabilities:

- Local and remote model inference
- GPU-accelerated model serving
- Model benchmarking
- Quantization evaluation
- Streaming token generation
- Context and KV cache management
- Continuous batching
- Inference performance optimization

### 2. AI API and Platform Services

A unified interface between applications and AI infrastructure.

Planned capabilities:

- OpenAI-compatible API
- Model-independent provider interface
- Model discovery and routing
- API key authentication
- Rate limiting and usage quotas
- Request cancellation and timeout management
- Concurrent request handling
- Token usage tracking
- Embeddings and retrieval-augmented generation

### 3. AI Agents and Skills

Richpong AI will implement its own agent runtime rather than
delegating its core execution architecture to an external
agent framework.

Planned capabilities:

- Agent configuration and instructions
- Agent execution loops
- Structured model outputs
- Tool discovery and execution
- Reusable agent skills
- Dynamic skill discovery and activation
- Skill versioning
- Agent planning and memory
- Multi-agent orchestration
- MCP integration
- Human approval boundaries
- Agent evaluation and continuous improvement

Skills will allow agents to acquire specialized workflows
without requiring changes to the underlying model weights.

Agents may propose improvements to existing skills, but
production skill changes must be evaluated, reviewed,
approved, and versioned.

### 4. AI Infrastructure and Platform Engineering

The infrastructure responsible for operating AI workloads
reliably and securely.

Planned capabilities:

- Dedicated GPU infrastructure
- Containerized services
- Kubernetes GPU workloads
- Infrastructure as code
- Model-aware scaling
- CI/CD automation
- Metrics, logging, and distributed tracing
- Security and tenant isolation
- Backup and disaster recovery

## Target Architecture

The following diagram represents our intended architecture.
Components will be introduced incrementally.

```mermaid
flowchart TD
    CLIENTS["Applications and External Clients"]
    API["Richpong AI API Gateway"]
    CONTROL["Model Registry and Routing"]
    AGENT["Agent Runtime"]
    SKILLS["Skill Engine"]
    TOOLS["Tool Engine"]
    MEMORY["Agent Memory"]
    RAG["Embeddings and RAG"]
    PROVIDER["Model Provider Interface"]
    INFERENCE["Inference Engine"]
    MODELS["Open-weight AI Models"]
    HARDWARE["GPU Infrastructure"]

    CLIENTS --> API
    API --> CONTROL
    API --> AGENT
    API --> RAG

    AGENT --> SKILLS
    AGENT --> TOOLS
    AGENT --> MEMORY
    AGENT --> RAG

    CONTROL --> PROVIDER
    AGENT --> PROVIDER
    RAG --> PROVIDER

    PROVIDER --> INFERENCE
    INFERENCE --> MODELS
    MODELS --> HARDWARE
```

The architecture separates application services, agent
execution, model providers, and inference infrastructure.

This allows models and inference engines to evolve without
requiring applications to rewrite their integrations.

## Engineering Roadmap

The project is divided into twelve engineering milestones.

| Milestone | Engineering Area | Status |
| --- | --- | --- |
| M01 | Development Environment | In Progress |
| M02 | LLM Internals and Model Evaluation | Planned |
| M03 | AI API Engineering | Planned |
| M04 | GPU Infrastructure and Model Serving | Planned |
| M05 | AI Gateway and Control Plane | Planned |
| M06 | Inference Performance Engineering | Planned |
| M07 | Embeddings and RAG | Planned |
| M08 | Agent and Skill Engineering | Planned |
| M09 | Agent Memory and Orchestration | Planned |
| M10 | Infrastructure Automation | Planned |
| M11 | Security, Observability and Reliability | Planned |
| M12 | Production Launch | Planned |

See [ROADMAP.md](ROADMAP.md) for the detailed implementation
plan and milestone progress.

## Technology Stack

The following technologies represent our initial engineering
direction. Final selections will be validated through
implementation and benchmarking.

| Engineering Area | Technology |
| --- | --- |
| API Development | TypeScript, Node.js |
| AI Systems | Python |
| Package Management | Yarn, uv |
| Local Inference | Under Evaluation |
| Production Inference | vLLM (Candidate) |
| Model Distribution | Hugging Face |
| Local GPU Acceleration | Apple Metal |
| Production GPU Acceleration | Hardware Dependent |
| API Standard | OpenAI-compatible |
| Database | PostgreSQL |
| Vector Storage | pgvector |
| Caching and Queues | Redis |
| Containerization | Docker |
| Orchestration | Kubernetes |
| Infrastructure as Code | Terraform |
| Observability | OpenTelemetry, Prometheus, Grafana |
| CI/CD | GitHub Actions |

## Model Strategy

Richpong AI is designed to remain model-independent.

Initial model families under consideration include:

- Qwen
- GPT-OSS
- DeepSeek

Models will be evaluated based on:

- Reasoning and response quality
- Code generation capabilities
- Tool-calling reliability
- Structured output reliability
- Memory requirements
- Inference latency
- Token generation throughput
- Concurrent request performance
- Licensing and commercial-use requirements

Model selection will be driven by measured performance
rather than popularity alone.

## Agent Skill Architecture

Skills are reusable instructions and resources that provide
agents with specialized workflows.

Potential runtime skills include:

- Kubernetes troubleshooting
- Infrastructure diagnostics
- Software engineering
- Document analysis
- Research and information gathering
- Digital product research

A skill may contain instructions, supporting resources,
tool requirements, safety constraints, and verification
criteria.

The platform will distinguish between two skill categories:

### Development Agent Skills

Skills used by engineering assistants contributing to
the Richpong AI codebase.

Planned location:

    .agents/skills/

### Runtime Agent Skills

Skills used by AI agents operating within the
Richpong AI platform.

Planned location:

    skills/

These are separate concerns and will evolve independently.

## Intended Applications

Richpong AI is being designed to support real applications,
including:

- DripforgeAI and its AI-powered tools
- CodeGenitor, an AI coding agent
- Autonomous research agents
- DevOps and infrastructure troubleshooting agents
- Document intelligence applications
- Third-party applications consuming our API

These integrations are planned and will be implemented
as the platform matures.

## Development Environment

Initial development takes place on Apple Silicon.

| Resource | Specification |
| --- | --- |
| Processor | Apple M1 Pro |
| Architecture | ARM64 |
| Unified Memory | 16 GB |
| Operating System | macOS |
| Production Environment | Dedicated GPU Server |

Local development will focus on smaller models,
application development, and integration testing.

Larger models and production inference workloads will
run on dedicated GPU infrastructure.

Production GPU specifications are pending verification.

## Getting Started

Richpong AI is currently establishing its engineering
foundation.

There is no runnable application or public API release yet.

Clone the repository once it is published, review the
engineering roadmap, and follow the milestone documentation.

Installation instructions, configuration examples, and
API usage guides will be added as the relevant components
become available.

## Engineering Principles

- Build incrementally.
- Understand systems before abstracting them.
- Prefer simplicity over unnecessary complexity.
- Write human-readable and maintainable code.
- Use meaningful variable and function names.
- Document engineering decisions and complex behavior.
- Benchmark before optimizing.
- Remain independent of individual model providers.
- Treat model-generated instructions as untrusted input.
- Verify functionality before declaring it complete.
- Build systems that solve real problems.

## Project Documentation

| Document | Purpose |
| --- | --- |
| [ROADMAP.md](ROADMAP.md) | Engineering milestones and progress |
| [AGENTS.md](AGENTS.md) | Engineering conventions and agent instructions |

Architecture decisions, benchmarks, operational runbooks,
and implementation guides will be added throughout
the development process.

## Contributing

Richpong AI is currently in its initial development phase.

Engineers working on the project should review ROADMAP.md
and AGENTS.md before implementing changes.

Contributions should prioritize readability, correctness,
security, documentation, and long-term maintainability.

Formal contribution guidelines will be introduced as
the project matures.

## Security

Credentials, API keys, private configuration, model weights,
and sensitive infrastructure state must not be committed
to the repository.

Agent permissions and execution boundaries must be enforced
by the application runtime rather than relying solely on
language model instructions.

A formal security policy will be introduced before
production deployment.

## License

The project license has not yet been selected.

Third-party models and dependencies remain subject to
their respective licenses.

## Project Vision

Richpong AI is a long-term engineering initiative focused
on building independent AI infrastructure and intelligent
systems that can be understood, extended, maintained,
and operated by engineers.

We are building the infrastructure behind AI, not just
applications that consume it.

---

**Richpong AI — Own the infrastructure behind intelligence.**

---

## Operational Inference Platform

The Richpong AI inference platform provides a provider-independent
AI inference service with native HTTP and OpenAI-compatible endpoints.

### Current capabilities

- Provider-independent inference contracts.
- Ollama model discovery and inference.
- Configurable provider and model registries.
- Streaming and non-streaming chat completions.
- Server-Sent Events (SSE).
- Token usage reporting.
- Request cancellation and inference deadlines.
- Normalized provider and HTTP errors.
- Runtime request and environment validation.
- Containerized API and inference engine.
- Liveness and readiness endpoints.
- 75 passing automated tests at milestone M03.

### Quick start

Requirements:

- Docker
- Docker Compose
- Sufficient memory and storage for the configured model

Install and start the platform:

```bash
./installation.sh
```

The installation script provisions the configured model,
builds the API container, and waits for service readiness.

### Service endpoints

| Service | Address |
|---|---|
| Richpong AI API | http://127.0.0.1:8080 |
| OpenAI-compatible base URL | http://127.0.0.1:8080/v1 |
| Ollama | http://127.0.0.1:11434 |

### API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health/live | Application liveness |
| GET | /health/ready | Model availability |
| GET | /api/v1/models | Native model discovery |
| POST | /api/v1/chat | Native chat inference |
| GET | /v1/models | OpenAI-compatible model discovery |
| POST | /v1/chat/completions | OpenAI-compatible chat inference |

### Discover available models

```bash
curl http://127.0.0.1:8080/v1/models
```

### Generate a streaming response

```bash
curl --no-buffer \
    http://127.0.0.1:8080/v1/chat/completions \
    -H "Content-Type: application/json" \
    -d '{
        "model": "richpong-chat",
        "messages": [
            {
                "role": "user",
                "content": "Explain AI inference."
            }
        ],
        "stream": true
    }'
```

### Environment configuration

| Variable | Default |
|---|---|
| OLLAMA_VERSION | latest |
| OLLAMA_PORT | 11434 |
| OLLAMA_MODEL | qwen3:8b |
| API_PORT | 8080 |
| PUBLIC_MODEL_ID | richpong-chat |
| INFERENCE_TIMEOUT_MS | 180000 |

Override these values in the local .env file.

### Development

```bash
yarn install --immutable
yarn build
yarn test
```

### Stop the platform

```bash
docker compose down
```

Downloaded models remain in the persistent Docker volume.

### Current limitations

The platform currently implements a text-only subset of
the OpenAI Chat Completions protocol.

Authentication, quotas, distributed inference, tool calling,
embeddings, GPU deployment and production observability
are planned capabilities.

The API is intended for local development and must not
be exposed publicly without appropriate security controls.

