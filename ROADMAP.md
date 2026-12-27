# Richpong AI — Engineering Roadmap

## Mission

Build, own, and operate a production-grade AI infrastructure
platform that serves open-weight AI models through our own API.

We will build incrementally, understand the underlying systems,
and document our engineering decisions as we progress.

## Development Environment

- Apple M1 Pro
- ARM64 architecture
- 16 GB memory
- 80 GiB available storage at project initialization
- TypeScript and Python
- Dedicated GPU server

## Phase 1 — AI Inference Foundation

### M01 — Development Environment

- [x] Create project directory
- [x] Inspect MacBook hardware
- [x] Inspect existing Docker containers
- [x] Verify available disk space
- [x] Verify development tools
- [x] Initialize Git repository
- [x] Establish project roadmap
- [x] Establish AGENTS.md
- [x] Establish engineering conventions
- [ ] Inspect remote GPU server
- [x] Configure containerized local inference
- [x] Verify first model inference
- [x] Complete initial Git commit

### M02 — LLM Internals and Model Evaluation

- [ ] Understand model architecture and inference lifecycle
- [ ] Explore tokenization
- [ ] Explore model weights and quantization
- [ ] Understand context windows
- [ ] Understand prefill and decoding
- [ ] Understand KV cache
- [ ] Evaluate candidate open-weight models
- [ ] Build model benchmarking tools
- [ ] Measure memory consumption
- [ ] Measure inference latency and throughput
- [ ] Document model selection decisions

### M03 — Build Our AI API

- [ ] Establish TypeScript API application
- [ ] Define API contracts
- [ ] Implement model-provider abstraction
- [ ] Implement chat completions
- [ ] Implement streaming responses
- [ ] Implement request cancellation
- [ ] Implement timeout handling
- [ ] Implement structured error handling
- [ ] Implement model discovery
- [ ] Implement automated tests
- [ ] Document API usage

## Phase 2 — Production AI Infrastructure

### M04 — GPU Server and Model Serving

- [ ] Inspect GPU hardware and available VRAM
- [ ] Verify GPU drivers
- [ ] Configure GPU container runtime
- [ ] Evaluate production inference engines
- [ ] Deploy selected inference engine
- [ ] Deploy selected production model
- [ ] Establish secure connectivity
- [ ] Benchmark remote inference
- [ ] Connect our API to remote inference

### M05 — AI Gateway and Control Plane

- [ ] Implement API key authentication
- [ ] Implement authorization
- [ ] Implement rate limiting
- [ ] Implement request quotas
- [ ] Implement model registry
- [ ] Implement model routing
- [ ] Implement concurrency control
- [ ] Implement request queues
- [ ] Implement token usage tracking

### M06 — Inference Performance Engineering

- [ ] Evaluate continuous batching
- [ ] Evaluate KV cache optimization
- [ ] Evaluate quantization strategies
- [ ] Implement backpressure
- [ ] Implement overload protection
- [ ] Build concurrent load tests
- [ ] Measure time to first token
- [ ] Measure inter-token latency
- [ ] Measure aggregate throughput
- [ ] Establish performance baselines

## Phase 3 — AI Intelligence Services

### M07 — Embeddings and RAG

- [ ] Evaluate embedding models
- [ ] Implement embeddings API
- [ ] Implement document ingestion
- [ ] Implement document chunking
- [ ] Configure PostgreSQL and pgvector
- [ ] Implement semantic retrieval
- [ ] Implement reranking
- [ ] Implement context construction
- [ ] Evaluate retrieval and generation quality

### M08 — Agent and Skill Engineering

- [ ] Define agent configuration and instructions
- [ ] Implement our own agent execution loop
- [ ] Implement structured model outputs
- [ ] Define tool contracts
- [ ] Implement tool registry
- [ ] Implement tool execution engine
- [ ] Design the runtime SKILL.md specification
- [ ] Implement skill discovery and loading
- [ ] Implement skill registry
- [ ] Implement skill selection and activation
- [ ] Implement skill versioning
- [ ] Implement execution limits and cancellation
- [ ] Implement tool permissions
- [ ] Implement human approval boundaries
- [ ] Implement MCP integration
- [ ] Build agent and skill evaluation tests
- [ ] Build our first functional AI agent

### M09 — Agent Memory and Orchestration

- [ ] Implement conversation state
- [ ] Implement short-term agent memory
- [ ] Implement persistent agent memory
- [ ] Implement context management
- [ ] Implement agent planning
- [ ] Implement durable agent workflows
- [ ] Implement multi-agent communication
- [ ] Implement agent delegation
- [ ] Implement execution recovery
- [ ] Implement agent performance evaluation
- [ ] Implement skill improvement feedback loops
- [ ] Implement human-reviewed skill updates
- [ ] Build practical Reddit research agent

## Phase 4 — AI Platform Engineering

### M10 — Kubernetes and Infrastructure Automation

- [ ] Containerize platform services
- [ ] Define infrastructure requirements
- [ ] Implement Terraform infrastructure
- [ ] Configure Kubernetes GPU workloads
- [ ] Implement resource management
- [ ] Implement model-aware scaling
- [ ] Implement CI/CD pipelines
- [ ] Implement deployment rollback

### M11 — Observability, Security and Reliability

- [ ] Implement structured logging
- [ ] Implement distributed tracing
- [ ] Implement Prometheus metrics
- [ ] Implement Grafana dashboards
- [ ] Monitor GPU utilization
- [ ] Monitor inference performance
- [ ] Implement tenant isolation
- [ ] Implement security policies
- [ ] Implement backup and recovery
- [ ] Test infrastructure failure scenarios

### M12 — Production Launch

- [ ] Integrate DripforgeAI
- [ ] Integrate CodeGenitor
- [ ] Publish API documentation
- [ ] Provide SDK examples
- [ ] Implement usage dashboards
- [ ] Establish service-level objectives
- [ ] Complete security review
- [ ] Complete performance review
- [ ] Complete operational readiness review
- [ ] Launch production AI platform

## Continuous Engineering Responsibilities

These responsibilities apply throughout every milestone.

- Maintain AGENTS.md
- Develop reusable agent skills as patterns emerge
- Document architecture decisions
- Maintain meaningful code comments
- Use human-readable variable and function names
- Write automated tests
- Protect credentials and sensitive information
- Record technical limitations and trade-offs
- Update roadmap progress
- Commit verified changes

## Definition of Done

A milestone is complete only when:

1. Its implementation works.
2. Its acceptance criteria have been verified.
3. Relevant automated tests pass.
4. Engineering decisions are documented.
5. Known limitations are recorded.
6. Roadmap progress is updated.
7. Changes are committed to Git.

## Engineering Principles

- Build incrementally.
- Understand before abstracting.
- Prefer simplicity over unnecessary complexity.
- Benchmark before optimizing.
- Remain model-independent.
- Never introduce infrastructure without a clear need.
- Write code for long-term maintainability.
- Build systems that solve real problems.
