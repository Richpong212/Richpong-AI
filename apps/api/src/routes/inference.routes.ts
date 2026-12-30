import type {
    FastifyInstance,
} from "fastify";

import type {
    InferenceService,
} from "@richpong-ai/inference";

import type {
    GenerationOptions,
} from "@richpong-ai/model-provider";

import { z } from "zod";

const generationOptionsSchema = z.strictObject({
    temperature: z.number().min(0).max(2).optional(),

    maxTokens: z.number()
        .int()
        .positive()
        .max(32768)
        .optional(),

    topP: z.number().min(0).max(1).optional(),

    stopSequences: z.array(
        z.string().min(1).max(256),
    ).max(16).optional(),
});

const chatRequestSchema = z.strictObject({
    model: z.string().trim().min(1).max(256),

    messages: z.array(
        z.strictObject({
            role: z.enum([
                "system",
                "user",
                "assistant",
            ]),

            content: z.string().max(100_000),
        }),
    ).min(1).max(256),

    options: generationOptionsSchema.optional(),
});

export function registerInferenceRoutes(
    application: FastifyInstance,
    inferenceService: InferenceService,
): void {
    application.get("/api/v1/models", async () => ({
        data: inferenceService.listModels(),
    }));

    application.post(
        "/api/v1/chat",
        async (request, reply) => {
            const payload = chatRequestSchema.parse(
                request.body,
            );

            const controller = new AbortController();

            function cancelDisconnectedRequest(): void {
                if (!reply.raw.writableFinished) {
                    controller.abort();
                }
            }

            // A disconnected client should not continue
            // consuming inference resources.
            reply.raw.once(
                "close",
                cancelDisconnectedRequest,
            );

            try {
                const options: GenerationOptions = {
                    ...(payload.options?.temperature !== undefined
                        ? {
                            temperature:
                                payload.options.temperature,
                        }
                        : {}),

                    ...(payload.options?.maxTokens !== undefined
                        ? {
                            maxTokens:
                                payload.options.maxTokens,
                        }
                        : {}),

                    ...(payload.options?.topP !== undefined
                        ? {
                            topP: payload.options.topP,
                        }
                        : {}),

                    ...(payload.options?.stopSequences !== undefined
                        ? {
                            stopSequences:
                                payload.options.stopSequences,
                        }
                        : {}),
                };

                return await inferenceService.chat({
                    model: payload.model,
                    messages: payload.messages,
                    options,
                    signal: controller.signal,
                });
            } finally {
                reply.raw.removeListener(
                    "close",
                    cancelDisconnectedRequest,
                );
            }
        },
    );
}
