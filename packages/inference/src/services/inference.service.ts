import type {
    ModelAvailability,
    InferenceAvailability,
} from "../contracts/availability.contract.js";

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

            ...(route.description !== undefined
                ? { description: route.description }
                : {}),

            ...(route.contextWindow !== undefined
                ? { contextWindow: route.contextWindow }
                : {}),

            ...(route.capabilities !== undefined
                ? { capabilities: route.capabilities }
                : {}),

        }));
    }

    /**
     * Discover installed models for administrative purposes.
     * Discovery does not automatically expose models to consumers.
     */


    async getAvailability(
        signal?: AbortSignal,
    ): Promise<InferenceAvailability> {
        const routes = this.models.list();

        const providerNames = [
            ...new Set(
                routes.map((route) => route.provider),
            ),
        ];

        // Discover each provider independently so that
        // one unavailable engine does not block others.
        const providerInventories = await Promise.all(
            providerNames.map(async (providerName) => {
                try {
                    const provider =
                        this.providers.get(providerName);

                    const discoveredModels =
                        await provider.listModels(signal);

                    return [
                        providerName,
                        new Set(
                            discoveredModels.map(
                                (model) => model.id,
                            ),
                        ),
                    ] as const;
                } catch {
                    return [
                        providerName,
                        null,
                    ] as const;
                }
            }),
        );

        const inventories = new Map(providerInventories);

        const models: ModelAvailability[] =
            routes.map((route) => {
                const inventory =
                    inventories.get(route.provider);

                if (!inventory) {
                    return {
                        id: route.id,
                        provider: route.provider,
                        status: "provider_unavailable",
                    };
                }

                return {
                    id: route.id,
                    provider: route.provider,
                    status: inventory.has(route.model)
                        ? "available"
                        : "model_missing",
                };
            });

        const availableCount = models.filter(
            (model) => model.status === "available",
        ).length;

        return {
            status: availableCount === 0
                ? "not_ready"
                : availableCount === models.length
                    ? "ready"
                    : "degraded",

            models,
        };
    }

    async checkModelAvailability(
        signal?: AbortSignal,
    ): Promise<boolean> {
        const availability =
            await this.getAvailability(signal);

        return availability.status !== "not_ready";
    }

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
