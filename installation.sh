#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIRECTORY="$(
    cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd
)"

cd "$PROJECT_DIRECTORY"

log() {
    printf '\n[Richpong AI] %s\n' "$1"
}

if ! command -v docker >/dev/null 2>&1; then
    log "Docker is required."
    exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
    log "Docker Compose is required."
    exit 1
fi

if ! docker info >/dev/null 2>&1; then
    log "The Docker daemon is unavailable."
    exit 1
fi

if [[ ! -f .env ]]; then
    cp .env.example .env
    log "Created local environment configuration."
fi

log "Starting the inference engine."

docker compose up -d --wait ollama

log "Provisioning the configured language model."

docker compose exec -T ollama sh -c \
    'ollama pull "${OLLAMA_MODEL:?Default model is not configured}"'

log "Building and starting the Richpong AI API."

docker compose up -d --build --wait api

log "Richpong AI is ready."

docker compose ps
