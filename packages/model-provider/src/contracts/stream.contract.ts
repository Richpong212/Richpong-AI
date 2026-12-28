import type {
    FinishReason,
    TokenUsage,
} from "./chat.contract.js";

export interface TextDeltaEvent {
    readonly type: "text_delta";
    readonly content: string;
}

export interface CompletionEvent {
    readonly type: "completion";
    readonly model: string;
    readonly finishReason: FinishReason;
    readonly usage?: TokenUsage;
}

/**
 * Normalized events emitted during inference.
 * Provider-specific streaming formats remain internal
 * to their respective implementations.
 */
export type ChatStreamEvent =
    | TextDeltaEvent
    | CompletionEvent;
