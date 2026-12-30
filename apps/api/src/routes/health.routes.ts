import type {
    FastifyInstance,
} from "fastify";

import type {
    InferenceService,
} from "@richpong-ai/inference";

import type {
    EnvironmentConfig,
} from "../config/environment.config.js";

export function registerHealthRoutes(
    application: FastifyInstance,
    inferenceService: InferenceService,
    configuration: EnvironmentConfig,
): void {
    application.get("/health/live", async () => ({
        status: "ok",
    }));

    application.get(
        "/health/ready",
        async (request, reply) => {
            try {
                const models =
                    await inferenceService.discoverProviderModels(
                        "ollama",
                        AbortSignal.timeout(3000),
                    );

                const modelAvailable = models.some(
                    (model) =>
                        model.upstreamModel ===
                        configuration.OLLAMA_MODEL,
                );

                if (!modelAvailable) {
                    return reply.code(503).send({
                        status: "not_ready",
                    });
                }

                return {
                    status: "ready",
                };
            } catch (error) {
                request.log.warn({ err: error });

                return reply.code(503).send({
                    status: "not_ready",
                });
            }
        },
    );
}
