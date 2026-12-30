import type {
    ChatResponse,
    ChatStreamEvent,
    ModelInformation,
} from "@richpong-ai/model-provider";

import type {
    InferenceRequest,
    InferenceModelInformation,
} from "../contracts/inference.contract.js";

import type {
    ProviderRegistry,
} from "../registry/provider.registry.js";

import type {
    ModelRegistry,
} from "../registry/model.registry.js";

/**
 * Coordinates inference independently of the underlying engine.
 *
 * Consumers interact with stable public model identifiers.
 * Provider-specific model names remain internal to routing.
 */
export class InferenceService {
    constructor(
        private readonly providers: ProviderRegistry,
        private readonly models: ModelRegistry,
    ) {}

    listModels(): readonly ModelInformation[] {
        return this.models.list().map((route) => ({
            id: route.id,
            provider: route.provider,
        }));
    }

    /**
     * Discover installed models for administrative purposes.
     * Discovery does not automatically expose models to consumers.
     */
    async discoverProviderModels(
        providerName: string,
        signal?: AbortSignal,
    ): Promise<readonly InferenceModelInformation[]> {
        const provider = this.providers.get(providerName);

        const models = await provider.listModels(signal);

        return models.map((model) => ({
            ...model,
            upstreamModel: model.id,
        }));
    }

    async chat(
        request: InferenceRequest,
    ): Promise<ChatResponse> {
        const route = this.models.resolve(request.model);

        const provider = this.providers.get(route.provider);

        const response = await provider.chat({
            ...request,
            model: route.model,
        });

        return {
            ...response,
            model: route.id,
        };
    }

    async *streamChat(
        request: InferenceRequest,
    ): AsyncIterable<ChatStreamEvent> {
        const route = this.models.resolve(request.model);

        const provider = this.providers.get(route.provider);

        for await (const event of provider.streamChat({
            ...request,
            model: route.model,
        })) {
            if (event.type === "completion") {
                yield {
                    ...event,
                    model: route.id,
                };

                continue;
            }

            yield event;
        }
    }
}
