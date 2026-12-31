import {
    InferenceService,
    ModelRegistry,
    ProviderRegistry,
} from "@richpong-ai/inference";

import {
    OllamaProvider,
} from "@richpong-ai/model-provider";

import type {
    EnvironmentConfig,
} from "./config/environment.config.js";

import {
    loadModelConfiguration,
} from "./config/models.config.js";

import type {
    ModelConfiguration,
} from "./config/models.config.js";

function resolveModelConfiguration(
    environment: EnvironmentConfig,
): ModelConfiguration {
    if (environment.MODEL_CONFIG_PATH !== undefined) {
        return loadModelConfiguration(
            environment.MODEL_CONFIG_PATH,
        );
    }

    // Preserve compatibility with existing installations
    // that use environment-based model configuration.
    return {
        version: 1,

        providers: [
            {
                id: "ollama",
                type: "ollama",
            },
        ],

        models: [
            {
                id: environment.PUBLIC_MODEL_ID,
                provider: "ollama",
                model: environment.OLLAMA_MODEL,
            },
        ],
    };
}

export function createInferenceService(
    environment: EnvironmentConfig,
): InferenceService {
    const configuration =
        resolveModelConfiguration(environment);

    const providers = new ProviderRegistry();

    for (const provider of configuration.providers) {
        switch (provider.type) {
            case "ollama":
                providers.register(
                    new OllamaProvider({
                        name: provider.id,

                        baseUrl:
                            provider.baseUrl ??
                            environment.OLLAMA_BASE_URL,

                        timeoutMs:
                            provider.timeoutMs ??
                            environment.INFERENCE_TIMEOUT_MS,
                    }),
                );

                break;
        }
    }

    const models = new ModelRegistry(providers);

    for (const model of configuration.models) {
        models.register({
            id: model.id,
            provider: model.provider,
            model: model.model,

            ...(model.description !== undefined
                ? { description: model.description }
                : {}),

            ...(model.contextWindow !== undefined
                ? { contextWindow: model.contextWindow }
                : {}),

            ...(model.capabilities !== undefined
                ? {
                    capabilities: Object.fromEntries(
                        Object.entries(model.capabilities)
                            .filter(([, value]) =>
                                value !== undefined,
                            ),
                    ),
                }
                : {}),

        });
    }

    return new InferenceService(
        providers,
        models,
    );
}
