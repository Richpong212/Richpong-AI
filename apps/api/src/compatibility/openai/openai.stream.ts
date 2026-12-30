import type {
    ChatStreamEvent,
} from "@richpong-ai/model-provider";

import {
    mapOpenAIUsage,
    mapOpenAIFinishReason,
} from "./openai.mapper.js";

import type {
    CompletionMetadata,
} from "./openai.mapper.js";

function encodeEvent(payload: unknown): string {
    return `data: ${JSON.stringify(payload)}\n\n`;
}

export async function* encodeOpenAIStream(
    iterator: AsyncIterator<ChatStreamEvent>,
    firstEvent: IteratorResult<ChatStreamEvent>,
    metadata: CompletionMetadata,
    includeUsage: boolean,
): AsyncGenerator<string> {
    const baseChunk = {
        ...metadata,
        object: "chat.completion.chunk",
    };

    try {
        yield encodeEvent({
            ...baseChunk,

            choices: [
                {
                    index: 0,
                    delta: {
                        role: "assistant",
                        content: "",
                    },
                    finish_reason: null,
                },
            ],

            ...(includeUsage ? { usage: null } : {}),
        });

        let currentEvent = firstEvent;

        while (!currentEvent.done) {
            const event = currentEvent.value;

            if (event.type === "text_delta") {
                yield encodeEvent({
                    ...baseChunk,

                    choices: [
                        {
                            index: 0,
                            delta: {
                                content: event.content,
                            },
                            finish_reason: null,
                        },
                    ],

                    ...(includeUsage
                        ? { usage: null }
                        : {}),
                });
            }

            if (event.type === "completion") {
                yield encodeEvent({
                    ...baseChunk,

                    choices: [
                        {
                            index: 0,
                            delta: {},

                            finish_reason:
                                mapOpenAIFinishReason(
                                    event.finishReason,
                                ),
                        },
                    ],

                    ...(includeUsage
                        ? { usage: null }
                        : {}),
                });

                if (
                    includeUsage &&
                    event.usage !== undefined
                ) {
                    yield encodeEvent({
                        ...baseChunk,
                        choices: [],
                        usage: mapOpenAIUsage(event.usage),
                    });
                }

                yield "data: [DONE]\n\n";

                return;
            }

            currentEvent = await iterator.next();
        }

        // Never report successful completion for a
        // prematurely terminated upstream stream.
        throw new Error(
            "Inference stream ended without completion.",
        );
    } finally {
        await iterator.return?.();
    }
}
