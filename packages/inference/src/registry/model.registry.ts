import type {
    ModelRoute,
} from "../contracts/inference.contract.js";

import {
    InferenceError,
} from "../errors/inference.error.js";

import type {
    ProviderRegistry,
} from "./provider.registry.js";

export class ModelRegistry {
    private readonly routes = new Map<string, ModelRoute>();

    constructor(
        private readonly providers: ProviderRegistry,
    ) {}

    register(route: ModelRoute): void {
        if (
            !route.id.trim() ||
            !route.model.trim() ||
            route.id !== route.id.trim() ||
            route.model !== route.model.trim()
        ) {
            throw new InferenceError(
                "INVALID_CONFIGURATION",
                "Model identifiers must be non-empty and trimmed.",
            );
        }

        if (this.routes.has(route.id)) {
            throw new InferenceError(
                "INVALID_CONFIGURATION",
                `Model "${route.id}" is already registered.`,
            );
        }

        // Reject invalid provider references during configuration.
        this.providers.get(route.provider);

        // Store an immutable copy of the routing configuration.
        this.routes.set(
            route.id,
            Object.freeze({
            ...route,

            ...(route.capabilities !== undefined
                ? {
                    capabilities: Object.freeze({
                        ...route.capabilities,
                    }),
                }
                : {}),
        }),
        );
    }

    resolve(modelId: string): ModelRoute {
        const route = this.routes.get(modelId);

        if (!route) {
            throw new InferenceError(
                "MODEL_NOT_FOUND",
                `Model "${modelId}" is not registered.`,
            );
        }

        return route;
    }

    list(): readonly ModelRoute[] {
        return Array.from(this.routes.values());
    }
}
