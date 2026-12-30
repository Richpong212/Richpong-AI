import { Readable } from "node:stream";

import type {
    FastifyInstance,
} from "fastify";

import {
    InferenceError,
} from "@richpong-ai/inference";

import type {
    InferenceService,
} from "@richpong-ai/inference";

import {
    ProviderError,
} from "@richpong-ai/model-provider";

import { ZodError } from "zod";

import {
    openAIChatRequestSchema,
} from "./openai.schema.js";

import {
    createCompletionMetadata,
    mapOpenAIRequest,
    mapOpenAIResponse,
} from "./openai.mapper.js";

import {
    encodeOpenAIStream,
} from "./openai.stream.js";

export function registerOpenAIRoutes(
    application: FastifyInstance,
    inferenceService: InferenceService,
): void {
    // Encapsulation keeps OpenAI-specific errors separate
    // from our native HTTP API error format.
    application.register(async (router) => {
        router.setErrorHandler(
            (error, request, reply) => {
                let statusCode = 500;
                let code = "internal_error";
                let message = "Inference request failed.";

                if (error instanceof ZodError) {
                    statusCode = 400;
                    code = "invalid_request_error";
                    message = "Request validation failed.";
                } else if (
                    error instanceof InferenceError &&
                    error.code === "MODEL_NOT_FOUND"
                ) {
                    statusCode = 404;
                    code = "model_not_found";
                    message = "Requested model is unavailable.";
                } else if (error instanceof ProviderError) {
                    code = error.code.toLowerCase();

                    switch (error.code) {
                        case "INVALID_REQUEST":
                            statusCode = 400;
                            break;

                        case "MODEL_NOT_FOUND":
                            statusCode = 404;
                            break;

                        case "RATE_LIMITED":
                            statusCode = 429;
                            break;

                        case "REQUEST_TIMEOUT":
                            statusCode = 504;
                            break;

                        case "REQUEST_CANCELLED":
                            statusCode = 408;
                            break;

                        case "PROVIDER_UNAVAILABLE":
                            statusCode = 503;
                            break;

                        case "UNSUPPORTED_CAPABILITY":
                            statusCode = 422;
                            break;

                        default:
                            statusCode = 502;
                    }
                } else if (
                    error instanceof Error &&
                    "statusCode" in error &&
                    typeof error.statusCode === "number" &&
                    error.statusCode >= 400 &&
                    error.statusCode < 500
                ) {
                    statusCode = error.statusCode;
                    code = "invalid_request_error";
                    message = "Invalid HTTP request.";
                }

                if (statusCode >= 500) {
                    request.log.error({ err: error });
                }

                return reply.code(statusCode).send({
                    error: {
                        message,

                        type: statusCode >= 500
                            ? "server_error"
                            : "invalid_request_error",

                        param: null,
                        code,
                    },
                });
            },
        );

        router.get("/v1/models", async () => ({
            object: "list",

            data: inferenceService.listModels().map(
                (model) => ({
                    id: model.id,
                    object: "model",
                    created: 0,
                    owned_by: "richpong-ai",
                }),
            ),
        }));

        router.post(
            "/v1/chat/completions",
            async (request, reply) => {
                const payload =
                    openAIChatRequestSchema.parse(
                        request.body,
                    );

                const controller = new AbortController();

                function cancelDisconnectedRequest(): void {
                    if (!reply.raw.writableFinished) {
                        controller.abort();
                    }
                }

                function releaseListener(): void {
                    reply.raw.removeListener(
                        "close",
                        cancelDisconnectedRequest,
                    );
                }

                reply.raw.once(
                    "close",
                    cancelDisconnectedRequest,
                );

                const metadata =
                    createCompletionMetadata(payload.model);

                const inferenceRequest = mapOpenAIRequest(
                    payload,
                    controller.signal,
                );

                if (!payload.stream) {
                    try {
                        const response =
                            await inferenceService.chat(
                                inferenceRequest,
                            );

                        return mapOpenAIResponse(
                            response,
                            metadata,
                        );
                    } finally {
                        releaseListener();
                    }
                }

                const iterator = inferenceService
                    .streamChat(inferenceRequest)
                    [Symbol.asyncIterator]();

                try {
                    // Resolve the first upstream event before
                    // committing the HTTP streaming response.
                    // Early failures can still return HTTP errors.
                    const firstEvent = await iterator.next();

                    if (firstEvent.done) {
                        throw new Error(
                            "Inference returned an empty stream.",
                        );
                    }

                    const stream = Readable.from(
                        encodeOpenAIStream(
                            iterator,
                            firstEvent,
                            metadata,
                            payload.stream_options
                                ?.include_usage ?? false,
                        ),
                        { objectMode: false },
                    );

                    stream.once("close", releaseListener);

                    stream.once("error", (error) => {
                        controller.abort();

                        request.log.error(
                            { err: error },
                            "Streaming inference failed.",
                        );
                    });

                    reply.header(
                        "Content-Type",
                        "text/event-stream; charset=utf-8",
                    );

                    reply.header(
                        "Cache-Control",
                        "no-cache, no-transform",
                    );

                    reply.header(
                        "X-Accel-Buffering",
                        "no",
                    );

                    return reply.send(stream);
                } catch (error) {
                    controller.abort();

                    await iterator.return?.();

                    releaseListener();

                    throw error;
                }
            },
        );
    });
}
