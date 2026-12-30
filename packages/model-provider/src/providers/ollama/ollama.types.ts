/**
 * Internal representations of Ollama's HTTP API.
 * These types must not become part of our public provider API.
 */

export interface OllamaModel {
    readonly name: string;
    readonly details?: {
        readonly parameter_size?: string;
        readonly quantization_level?: string;
    };
}

export interface OllamaModelsResponse {
    readonly models: readonly OllamaModel[];
}

export interface OllamaChatResponse {
    readonly model: string;
    readonly message: {
        readonly role: string;
        readonly content: string;
    };
    readonly done: boolean;
    readonly done_reason?: string;
    readonly prompt_eval_count?: number;
    readonly eval_count?: number;
}

export interface OllamaProviderOptions {
    readonly name?: string;
    readonly baseUrl: string;
    readonly timeoutMs?: number;
}
