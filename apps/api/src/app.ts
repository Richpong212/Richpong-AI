import { registerOpenAIRoutes } from "./compatibility/openai/openai.routes.js";

import Fastify from "fastify";

import type {
    InferenceService,
} from "@richpong-ai/inference";

import type {
    EnvironmentConfig,
} from "./config/environment.config.js";

import {
    registerErrorHandler,
} from "./errors/http.error.js";

import {
    registerHealthRoutes,
} from "./routes/health.routes.js";

import {
    registerInferenceRoutes,
} from "./routes/inference.routes.js";

export function createApplication(
    configuration: EnvironmentConfig,
    inferenceService: InferenceService,
) {
    const application = Fastify({
        logger: configuration.NODE_ENV !== "test",
        bodyLimit: 1_048_576,
        requestTimeout: 30_000,
    });

    registerErrorHandler(application);

    registerHealthRoutes(
        application,
        inferenceService,
        configuration,
    );

    registerInferenceRoutes(
        application,
        inferenceService,
    );

    registerOpenAIRoutes(
        application,
        inferenceService,
    );

    return application;
}
