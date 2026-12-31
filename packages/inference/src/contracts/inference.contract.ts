import type {
    ChatRequest,
    ModelInformation,
} from "@richpong-ai/model-provider";

/**
 * Maps a stable public model identifier to a concrete
 * model hosted by a registered inference provider.
 */
export interface ModelRoute {
    readonly description?: string;

    readonly contextWindow?: number;

    readonly capabilities?: NonNullable<
        ModelInformation["capabilities"]
    >;

    readonly id: string;
    readonly provider: string;
    readonly model: string;
}

export type InferenceRequest = ChatRequest;

export interface InferenceModelInformation
    extends ModelInformation {
    readonly upstreamModel: string;
}
