import type {
    FastifyInstance,
} from "fastify";

import type {
    InferenceService,
} from "@richpong-ai/inference";

export function registerHealthRoutes(
    application: FastifyInstance,
    inferenceService: InferenceService,
): void {
    application.get("/health/live", async () => ({
        status: "ok",
    }));

    application.get(
        "/health/ready",
        async (request, reply) => {
            try {
                const modelsAvailable =
                    await inferenceService
                        .checkModelAvailability(
                            AbortSignal.timeout(3000),
                        );

                if (!modelsAvailable) {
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
