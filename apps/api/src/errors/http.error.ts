import type {
    FastifyInstance,
} from "fastify";

import {
    ProviderError,
} from "@richpong-ai/model-provider";

import type {
    ProviderErrorCode,
} from "@richpong-ai/model-provider";

import {
    InferenceError,
} from "@richpong-ai/inference";

import { ZodError } from "zod";

const providerStatusCodes: Record<
    ProviderErrorCode,
    number
> = {
    INVALID_REQUEST: 400,
    AUTHENTICATION_FAILED: 502,
    MODEL_NOT_FOUND: 404,
    UNSUPPORTED_CAPABILITY: 422,
    RATE_LIMITED: 429,
    PROVIDER_UNAVAILABLE: 503,
    REQUEST_TIMEOUT: 504,
    REQUEST_CANCELLED: 408,
    INVALID_RESPONSE: 502,
    INFERENCE_FAILED: 502,
};

export function registerErrorHandler(
    application: FastifyInstance,
): void {
    application.setErrorHandler(
        (error, request, reply) => {
            if (error instanceof ZodError) {
                return reply.code(400).send({
                    error: {
                        code: "INVALID_REQUEST",
                        message: "Request validation failed.",
                        details: error.issues.map((issue) => ({
                            path: issue.path.join("."),
                            message: issue.message,
                        })),
                    },
                });
            }

            if (error instanceof InferenceError) {
                if (error.code === "MODEL_NOT_FOUND") {
                    return reply.code(404).send({
                        error: {
                            code: error.code,
                            message: "The requested model is unavailable.",
                        },
                    });
                }

                request.log.error({ err: error });

                return reply.code(500).send({
                    error: {
                        code: "INTERNAL_ERROR",
                        message: "Inference configuration failed.",
                    },
                });
            }

            if (error instanceof ProviderError) {
                const statusCode =
                    providerStatusCodes[error.code];

                if (statusCode >= 500) {
                    request.log.error({ err: error });
                }

                return reply.code(statusCode).send({
                    error: {
                        code: error.code,
                        message: "The inference request failed.",
                        retryable: error.retryable,
                    },
                });
            }

            // Preserve framework-level client errors, including
            // malformed JSON and request body size violations.
            if (
                error instanceof Error &&
                "statusCode" in error &&
                typeof error.statusCode === "number" &&
                error.statusCode >= 400 &&
                error.statusCode < 500
            ) {
                return reply.code(error.statusCode).send({
                    error: {
                        code: "INVALID_REQUEST",
                        message: "The HTTP request is invalid.",
                    },
                });
            }

            request.log.error({ err: error });

            return reply.code(500).send({
                error: {
                    code: "INTERNAL_ERROR",
                    message: "An unexpected error occurred.",
                },
            });
        },
    );
}
