import type {
    ChatRequest,
    ChatResponse,
} from "./chat.contract.js";

import type {
    ChatStreamEvent,
} from "./stream.contract.js";

import type {
    ModelInformation,
} from "./model.contract.js";

/**
 * Common contract implemented by every inference provider.
 *
 * The application depends on this interface rather than
 * the transport protocol or API of a specific engine.
 */
export interface ModelProvider {
    readonly name: string;

    listModels(
        signal?: AbortSignal,
    ): Promise<readonly ModelInformation[]>;

    chat(
        request: ChatRequest,
    ): Promise<ChatResponse>;

    streamChat(
        request: ChatRequest,
    ): AsyncIterable<ChatStreamEvent>;
}
