import type {
    ModelProvider,
} from "@richpong-ai/model-provider";

import {
    InferenceError,
} from "../errors/inference.error.js";

/**
 * Maintains the inference providers available to the platform.
 *
 * Duplicate registrations are rejected to prevent accidentally
 * replacing an active provider configuration.
 */
export class ProviderRegistry {
    private readonly providers = new Map<string, ModelProvider>();

    register(provider: ModelProvider): void {
        if (
            !provider.name.trim() ||
            provider.name !== provider.name.trim()
        ) {
            throw new InferenceError(
                "INVALID_CONFIGURATION",
                "Provider name must be non-empty and trimmed.",
            );
        }

        if (this.providers.has(provider.name)) {
            throw new InferenceError(
                "PROVIDER_ALREADY_REGISTERED",
                `Provider "${provider.name}" is already registered.`,
            );
        }

        this.providers.set(provider.name, provider);
    }

    get(providerName: string): ModelProvider {
        const provider = this.providers.get(providerName);

        if (!provider) {
            throw new InferenceError(
                "PROVIDER_NOT_FOUND",
                `Provider "${providerName}" is not registered.`,
            );
        }

        return provider;
    }

    has(providerName: string): boolean {
        return this.providers.has(providerName);
    }

    list(): readonly ModelProvider[] {
        return Array.from(this.providers.values());
    }
}
