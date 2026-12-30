import {
    OllamaProvider,
} from "@richpong-ai/model-provider";

import {
    InferenceService,
    ModelRegistry,
    ProviderRegistry,
} from "@richpong-ai/inference";

import type {
    EnvironmentConfig,
} from "./config/environment.config.js";

export function createInferenceService(
    configuration: EnvironmentConfig,
): InferenceService {
    const providers = new ProviderRegistry();

    const ollamaProvider = new OllamaProvider({
        baseUrl: configuration.OLLAMA_BASE_URL,
        timeoutMs: configuration.INFERENCE_TIMEOUT_MS,
    });

    providers.register(ollamaProvider);

    const models = new ModelRegistry(providers);

    models.register({
        id: configuration.PUBLIC_MODEL_ID,
        provider: ollamaProvider.name,
        model: configuration.OLLAMA_MODEL,
    });

    return new InferenceService(
        providers,
        models,
    );
}
