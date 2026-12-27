# Richpong AI — Engineering Agent Instructions

## 1. Project Context

Richpong AI is an independent, self-hosted AI infrastructure
platform built and maintained by its engineering team.

ROADMAP.md is the source of truth for project milestones.

The platform includes:

- AI inference infrastructure
- OpenAI-compatible API
- Model management and routing
- Embeddings and retrieval systems
- Custom AI agent runtime
- Extensible agent skill system
- Agent memory and orchestration
- Production GPU infrastructure

We use existing open-weight foundation models while building
our own platform and agent capabilities.

## 2. Engineering Workflow

- Read ROADMAP.md before starting implementation.
- Identify the current milestone and its objectives.
- Inspect existing code before making changes.
- Implement only what the current task requires.
- Create files and directories incrementally.
- Do not scaffold future milestones.
- Do not introduce unnecessary dependencies.
- Verify implementation before reporting completion.
- Update documentation when behavior changes.
- Never mark unverified work as complete.
- No overskills engineering

## 3. Code Quality

Code must be human-readable, maintainable, and explicit.

- Use meaningful variable names.
- Use descriptive function and class names.
- Prefer small, focused functions.
- Avoid unnecessary abstractions.
- Avoid unexplained magic numbers.
- Avoid duplicated business logic.
- Keep dependencies explicit.
- Handle errors intentionally.
- Prefer readability over clever implementations.

## 4. Code Documentation

Documentation is part of the implementation.

- Document public functions and interfaces.
- Explain non-obvious engineering decisions.
- Document function parameters when necessary.
- Document return values and expected errors.
- Explain complex algorithms and execution flows.
- Document concurrency and resource-management behavior.
- Keep comments synchronized with implementation.
- Avoid comments that merely repeat obvious code.

Comments should explain intent, reasoning, and constraints.

## 5. TypeScript Standards

- Use strict TypeScript configuration.
- Avoid any unless explicitly justified.
- Prefer unknown for untrusted external data.
- Validate data at system boundaries.
- Use explicit return types for public functions.
- Use camelCase for variables and functions.
- Use PascalCase for classes, interfaces, and types.
- Handle asynchronous failures explicitly.
- Support cancellation for long-running operations.

## 6. Python Standards

- Follow PEP 8 conventions.
- Use type hints for function parameters and return values.
- Use descriptive snake_case identifiers.
- Use PascalCase for classes.
- Document public functions with meaningful docstrings.
- Manage resources explicitly.
- Avoid unnecessary global state.
- Handle specific exceptions where possible.

## 7. Architecture Principles

- Build first, abstract when justified.
- Maintain clear component responsibilities.
- Keep application logic independent of model providers.
- Separate inference from agent orchestration.
- Separate tool execution from model-generated instructions.
- Introduce distributed systems only when necessary.
- Benchmark before optimizing.
- Record significant architecture decisions.

## 8. Security and Safety

- Never hardcode credentials.
- Never commit secrets or API keys.
- Validate external inputs.
- Apply least-privilege access.
- Treat model-generated instructions as untrusted.
- Enforce tool permissions outside the language model.
- Require approval for destructive agent actions.
- Never expose sensitive information in logs.
- Never modify unrelated infrastructure without approval.

## 9. Testing and Verification

- Test critical business logic.
- Test expected failure scenarios.
- Test external service boundaries.
- Verify timeout and cancellation behavior.
- Test agent execution limits and permissions.
- Do not remove tests merely to make a build pass.
- Report test failures and known limitations.

## 10. AI Agent Engineering

Richpong AI will implement its own agent runtime.

The runtime must support:

- Agent configuration and instructions
- Model-independent execution
- Tool discovery and execution
- Skill discovery and activation
- Context management
- Persistent memory
- Execution limits
- Permission enforcement
- Evaluation and improvement

Do not delegate core agent-runtime responsibilities to
third-party agent frameworks without an explicit decision.

## 11. Agent Skills

Development agent skills and runtime agent skills are
separate concerns.

Development agent skills:

    .agents/skills/<skill-name>/SKILL.md

Runtime agent skills:

    skills/<skill-name>/SKILL.md

Create skills when a repeatable engineering or operational
workflow has been established.

Every skill should define:

- Name and description
- Purpose
- Activation conditions
- Execution workflow
- Required tools
- Safety constraints
- Expected output
- Verification criteria

Skill improvements must be tested, reviewed, and versioned.

Runtime agents may propose skill improvements but must not
deploy unreviewed changes to production skills.

## 12. Git and Change Management

- Keep commits focused and meaningful.
- Do not commit generated model weights.
- Do not commit credentials or local configuration.
- Do not overwrite unrelated user changes.
- Do not perform destructive Git operations without approval.
- Document significant changes.

## 13. Definition of Done

An implementation is complete when:

1. The requested functionality works.
2. Relevant tests pass.
3. Error scenarios are handled.
4. Code is readable and documented.
5. Security implications are considered.
6. Known limitations are recorded.
7. Relevant roadmap tasks are updated.

## 14. Communication

When completing an engineering task, report:

- What was implemented
- Files created or modified
- Engineering decisions made
- Verification performed
- Known limitations
- Recommended next step

Do not claim that work has been completed without evidence.

## 15. Continuous Improvement

This document evolves with the project.

When we discover a repeatable workflow, consider creating
a reusable development skill.

When we establish a new engineering convention, document it.

When we encounter a failure, record the cause and solution
where it will help future engineers and agents.
