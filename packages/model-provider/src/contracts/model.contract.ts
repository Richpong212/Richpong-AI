export interface ModelCapabilities {
    readonly chat: boolean;
    readonly streaming: boolean;
    readonly embeddings: boolean;
    readonly toolCalling: boolean;
    readonly vision: boolean;
    readonly reasoning: boolean;
}

/**
 * Metadata describing a model available through a provider.
 * Optional fields represent information that may not be
 * exposed by every inference engine.
 */
export interface ModelInformation {
    readonly description?: string;
    readonly id: string;
    readonly provider: string;
    readonly capabilities?: Partial<ModelCapabilities>;
    readonly contextWindow?: number;
    readonly parameterSize?: string;
    readonly quantization?: string;
}
