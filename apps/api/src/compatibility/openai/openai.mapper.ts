import { randomUUID } from "node:crypto";

import type {
    ChatRequest,
    ChatResponse,
    FinishReason,
    TokenUsage,
} from "@richpong-ai/model-provider";

import type {
    OpenAIChatRequest,
} from "./openai.schema.js";

export interface CompletionMetadata {
    readonly id: string;
    readonly created: number;
    readonly model: string;
}

export function createCompletionMetadata(
    model: string,
): CompletionMetadata {
    return {
        id: `chatcmpl-${randomUUID()}`,
        created: Math.floor(Date.now() / 1000),
        model,
    };
}

export function mapOpenAIRequest(
    request: OpenAIChatRequest,
    signal: AbortSignal,
): ChatRequest {
    const maxTokens =
        request.max_completion_tokens ??
        request.max_tokens;

    const stopSequences =
        typeof request.stop === "string"
            ? [request.stop]
            : request.stop;

    return {
        model: request.model,
        messages: request.messages,
        signal,

        options: {
            ...(request.temperature !== undefined
                ? { temperature: request.temperature }
                : {}),

            ...(maxTokens !== undefined
                ? { maxTokens }
                : {}),

            ...(request.top_p !== undefined
                ? { topP: request.top_p }
                : {}),

            ...(stopSequences !== undefined
                ? { stopSequences }
                : {}),
        },
    };
}

export function mapOpenAIUsage(
    usage: TokenUsage,
) {
    return {
        prompt_tokens: usage.inputTokens,
        completion_tokens: usage.outputTokens,
        total_tokens: usage.totalTokens,
    };
}

export function mapOpenAIFinishReason(
    reason: FinishReason,
): "stop" | "length" | "content_filter" | null {
    switch (reason) {
        case "stop":
        case "length":
        case "content_filter":
            return reason;

        default:
            return null;
    }
}

export function mapOpenAIResponse(
    response: ChatResponse,
    metadata: CompletionMetadata,
) {
    return {
        ...metadata,

        object: "chat.completion",

        choices: [
            {
                index: 0,

                message: {
                    role: "assistant",
                    content: response.content,
                },

                finish_reason: mapOpenAIFinishReason(
                    response.finishReason,
                ),
            },
        ],

        ...(response.usage !== undefined
            ? {
                usage: mapOpenAIUsage(response.usage),
            }
            : {}),
    };
}
