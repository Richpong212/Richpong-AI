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
                const availability =
                    await inferenceService.getAvailability(
                        AbortSignal.timeout(3000),
                    );

                if (availability.status === "not_ready") {
                    return reply.code(503).send({
                        status: "not_ready",
                    });
                }

                // A partially available inference platform
                // can still serve requests successfully.
                return {
                    status: availability.status,
                };
            } catch (error) {
                request.log.warn({ err: error });

                return reply.code(503).send({
                    status: "not_ready",
                });
            }
        },
    );

    application.get(
        "/health/models",
        async () => {
            return inferenceService.getAvailability(
                AbortSignal.timeout(3000),
            );
        },
    );
}
