import {
    ProviderError,
} from "../../errors/provider.error.js";

import type {
    OllamaModelsResponse,
    OllamaChatResponse,
} from "./ollama.types.js";

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return typeof value === "object" &&
        value !== null &&
        !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
    return value === undefined || typeof value === "string";
}

function isOptionalTokenCount(value: unknown): boolean {
    return value === undefined ||
        (
            typeof value === "number" &&
            Number.isSafeInteger(value) &&
            value >= 0
        );
}

function invalidResponse(message: string): never {
    throw new ProviderError({
        provider: "ollama",
        code: "INVALID_RESPONSE",
        message,
    });
}

export function validateModelsResponse(
    value: unknown,
): OllamaModelsResponse {
    if (!isRecord(value) || !Array.isArray(value.models)) {
        invalidResponse("Invalid Ollama model list.");
    }

    for (const model of value.models) {
        if (!isRecord(model) || typeof model.name !== "string") {
            invalidResponse("Invalid Ollama model metadata.");
        }

        if (model.details !== undefined) {
            if (
                !isRecord(model.details) ||
                !isOptionalString(model.details.parameter_size) ||
                !isOptionalString(model.details.quantization_level)
            ) {
                invalidResponse("Invalid Ollama model details.");
            }
        }
    }

    return value as unknown as OllamaModelsResponse;
}

export function validateChatResponse(
    value: unknown,
): OllamaChatResponse {
    if (
        !isRecord(value) ||
        typeof value.model !== "string" ||
        typeof value.done !== "boolean" ||
        !isRecord(value.message) ||
        typeof value.message.role !== "string" ||
        typeof value.message.content !== "string" ||
        !isOptionalString(value.done_reason) ||
        !isOptionalTokenCount(value.prompt_eval_count) ||
        !isOptionalTokenCount(value.eval_count)
    ) {
        invalidResponse("Invalid Ollama chat response.");
    }

    return value as unknown as OllamaChatResponse;
}
