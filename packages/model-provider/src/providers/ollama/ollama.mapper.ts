import type {
    ChatRequest,
    ChatResponse,
    FinishReason,
    ModelInformation,
    TokenUsage,
} from "../../index.js";

import type {
    OllamaModel,
    OllamaChatResponse,
} from "./ollama.types.js";

export function mapChatRequest(
    request: ChatRequest,
    stream: boolean,
) {
    return {
        model: request.model,
        messages: request.messages,
        stream,
        options: {
            temperature: request.options?.temperature,
            num_predict: request.options?.maxTokens,
            top_p: request.options?.topP,
            stop: request.options?.stopSequences,
        },
    };
}

export function mapFinishReason(
    reason?: string,
): FinishReason {
    switch (reason) {
        case "stop":
            return "stop";
        case "length":
            return "length";
        default:
            return "unknown";
    }
}

export function mapTokenUsage(
    response: OllamaChatResponse,
): TokenUsage | undefined {
    const inputTokens = response.prompt_eval_count;
    const outputTokens = response.eval_count;

    if (
        inputTokens === undefined ||
        outputTokens === undefined
    ) {
        return undefined;
    }

    return {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
    };
}

export function mapChatResponse(
    response: OllamaChatResponse,
): ChatResponse {
    const usage = mapTokenUsage(response);

    return {
        model: response.model,
        content: response.message.content,
        finishReason: mapFinishReason(response.done_reason),
        ...(usage !== undefined ? { usage } : {}),
    };
}

export function mapModel(
    model: OllamaModel,
): ModelInformation {
    const parameterSize = model.details?.parameter_size;
    const quantization = model.details?.quantization_level;

    return {
        id: model.name,
        provider: "ollama",
        ...(parameterSize !== undefined
            ? { parameterSize }
            : {}),
        ...(quantization !== undefined
            ? { quantization }
            : {}),
    };
}

export function mapCompletionEvent(
    response: OllamaChatResponse,
): import("../../contracts/stream.contract.js").CompletionEvent {
    const usage = mapTokenUsage(response);

    return {
        type: "completion",
        model: response.model,
        finishReason: mapFinishReason(response.done_reason),
        ...(usage !== undefined ? { usage } : {}),
    };
}
