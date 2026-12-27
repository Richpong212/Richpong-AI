#!/usr/bin/env bash

set -euo pipefail

# Allow the installer to run from any working directory.
PROJECT_DIRECTORY="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "${PROJECT_DIRECTORY}"

log_info() {
    printf '[INFO] %s\n' "$1"
}

log_error() {
    printf '[ERROR] %s\n' "$1" >&2
}

verify_dependencies() {
    if ! command -v docker >/dev/null 2>&1; then
        log_error "Docker is required."
        exit 1
    fi

    if ! docker compose version >/dev/null 2>&1; then
        log_error "Docker Compose is required."
        exit 1
    fi

    if ! docker info >/dev/null 2>&1; then
        log_error "Docker is not running."
        exit 1
    fi
}

prepare_environment() {
    # Preserve existing user configuration.
    if [[ ! -f .env ]]; then
        log_info "Creating environment configuration."
        cp .env.example .env
    fi
}

start_inference_infrastructure() {
    log_info "Starting inference infrastructure."

    docker compose up -d --wait
}

install_default_model() {
    log_info "Preparing the configured language model."

    docker compose exec -T ollama sh -c \
        'ollama pull "${OLLAMA_MODEL:?Default model is not configured}"'
}

main() {
    log_info "Initializing Richpong AI."

    verify_dependencies
    prepare_environment
    start_inference_infrastructure
    install_default_model

    log_info "Richpong AI inference infrastructure is ready."
}

main "$@"
