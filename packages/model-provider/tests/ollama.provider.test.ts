import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    OllamaProvider,
    ProviderError,
} from "../src/index.js";

import type {
    ChatRequest,
    ChatStreamEvent,
} from "../src/index.js";

const baseUrl = "http://127.0.0.1:11434";

const chatRequest: ChatRequest = {
    model: "qwen3:8b",
    messages: [
        {
            role: "user",
            content: "Explain AI inference.",
        },
    ],
};

function createProvider(timeoutMs = 1000): OllamaProvider {
    return new OllamaProvider({
        baseUrl,
        timeoutMs,
    });
}

function createChatResponse() {
    return {
        model: "qwen3:8b",
        message: {
            role: "assistant",
            content: "Inference generates predictions.",
        },
        done: true,
        done_reason: "stop",
        prompt_eval_count: 10,
        eval_count: 5,
    };
}

function mockFetch() {
    const fetchMock = vi.fn<typeof fetch>();

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
}

function createStreamingResponse(
    records: readonly unknown[],
): Response {
    const body = records
        .map((record) => JSON.stringify(record))
        .join("\n");

    return new Response(body, {
        headers: {
            "Content-Type": "application/x-ndjson",
        },
    });
}

async function collectEvents(
    stream: AsyncIterable<ChatStreamEvent>,
): Promise<ChatStreamEvent[]> {
    const events: ChatStreamEvent[] = [];

    for await (const event of stream) {
        events.push(event);
    }

    return events;
}

describe("Ollama provider", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    describe("Configuration", () => {
        it.each([
            "invalid-url",
            "ftp://localhost",
            "http://user:password@localhost",
        ])("rejects invalid base URL: %s", (url) => {
            expect(() => new OllamaProvider({
                baseUrl: url,
            })).toThrow(ProviderError);
        });
    });

    describe("Model discovery", () => {
        it("returns normalized model metadata", async () => {
            const fetchMock = mockFetch();

            fetchMock.mockResolvedValue(
                Response.json({
                    models: [
                        {
                            name: "qwen3:8b",
                            details: {
                                parameter_size: "8.2B",
                                quantization_level: "Q4_K_M",
                            },
                        },
                    ],
                }),
            );

            const models = await createProvider().listModels();

            expect(models).toEqual([
                {
                    id: "qwen3:8b",
                    provider: "ollama",
                    parameterSize: "8.2B",
                    quantization: "Q4_K_M",
                },
            ]);

            expect(fetchMock).toHaveBeenCalledWith(
                `${baseUrl}/api/tags`,
                expect.objectContaining({
                    method: "GET",
                }),
            );
        });

        it("supports an empty model registry", async () => {
            mockFetch().mockResolvedValue(
                Response.json({ models: [] }),
            );

            await expect(
                createProvider().listModels(),
            ).resolves.toEqual([]);
        });

        it("rejects invalid model metadata", async () => {
            mockFetch().mockResolvedValue(
                Response.json({
                    models: [{ name: 123 }],
                }),
            );

            await expect(
                createProvider().listModels(),
            ).rejects.toMatchObject({
                code: "INVALID_RESPONSE",
            });
        });
    });

    describe("Non-streaming inference", () => {
        it("returns a normalized chat response", async () => {
            mockFetch().mockResolvedValue(
                Response.json(createChatResponse()),
            );

            await expect(
                createProvider().chat(chatRequest),
            ).resolves.toEqual({
                model: "qwen3:8b",
                content: "Inference generates predictions.",
                finishReason: "stop",
                usage: {
                    inputTokens: 10,
                    outputTokens: 5,
                    totalTokens: 15,
                },
            });
        });

        it("maps generation options to Ollama", async () => {
            const fetchMock = mockFetch();

            fetchMock.mockResolvedValue(
                Response.json(createChatResponse()),
            );

            await createProvider().chat({
                ...chatRequest,
                options: {
                    temperature: 0.2,
                    maxTokens: 100,
                    topP: 0.9,
                    stopSequences: ["END"],
                },
            });

            expect(fetchMock).toHaveBeenCalledWith(
                `${baseUrl}/api/chat`,
                expect.objectContaining({
                    method: "POST",
                    body: expect.any(String),
                }),
            );

            const requestOptions = fetchMock.mock.calls[0]?.[1];

            expect(
                JSON.parse(String(requestOptions?.body)),
            ).toMatchObject({
                model: "qwen3:8b",
                stream: false,
                options: {
                    temperature: 0.2,
                    num_predict: 100,
                    top_p: 0.9,
                    stop: ["END"],
                },
            });
        });

        it("rejects an empty model before sending HTTP requests", async () => {
            const fetchMock = mockFetch();

            await expect(
                createProvider().chat({
                    ...chatRequest,
                    model: "",
                }),
            ).rejects.toMatchObject({
                code: "INVALID_REQUEST",
            });

            expect(fetchMock).not.toHaveBeenCalled();
        });

        it("rejects incomplete inference responses", async () => {
            mockFetch().mockResolvedValue(
                Response.json({
                    ...createChatResponse(),
                    done: false,
                }),
            );

            await expect(
                createProvider().chat(chatRequest),
            ).rejects.toMatchObject({
                code: "INVALID_RESPONSE",
            });
        });

        it("rejects malformed JSON responses", async () => {
            mockFetch().mockResolvedValue(
                new Response("invalid JSON"),
            );

            await expect(
                createProvider().chat(chatRequest),
            ).rejects.toMatchObject({
                code: "INVALID_RESPONSE",
            });
        });
    });

    describe("HTTP failures", () => {
        it.each([
            [400, "INVALID_REQUEST"],
            [401, "AUTHENTICATION_FAILED"],
            [404, "MODEL_NOT_FOUND"],
            [429, "RATE_LIMITED"],
            [500, "INFERENCE_FAILED"],
            [503, "PROVIDER_UNAVAILABLE"],
            [504, "REQUEST_TIMEOUT"],
        ])("normalizes HTTP %s to %s", async (status, code) => {
            mockFetch().mockResolvedValue(
                new Response(null, {
                    status: Number(status),
                }),
            );

            await expect(
                createProvider().chat(chatRequest),
            ).rejects.toMatchObject({
                code,
                statusCode: status,
            });
        });

        it("normalizes network failures", async () => {
            mockFetch().mockRejectedValue(
                new TypeError("Connection refused"),
            );

            await expect(
                createProvider().chat(chatRequest),
            ).rejects.toMatchObject({
                code: "PROVIDER_UNAVAILABLE",
                retryable: true,
            });
        });
    });

    describe("Streaming inference", () => {
        it("emits text deltas followed by completion", async () => {
            const fetchMock = mockFetch();

            fetchMock.mockResolvedValue(
                createStreamingResponse([
                    {
                        ...createChatResponse(),
                        message: {
                            role: "assistant",
                            content: "Hello",
                        },
                        done: false,
                    },
                    {
                        ...createChatResponse(),
                        message: {
                            role: "assistant",
                            content: " world",
                        },
                        done: false,
                    },
                    {
                        ...createChatResponse(),
                        message: {
                            role: "assistant",
                            content: "",
                        },
                    },
                ]),
            );

            const events = await collectEvents(
                createProvider().streamChat(chatRequest),
            );

            expect(events).toEqual([
                {
                    type: "text_delta",
                    content: "Hello",
                },
                {
                    type: "text_delta",
                    content: " world",
                },
                {
                    type: "completion",
                    model: "qwen3:8b",
                    finishReason: "stop",
                    usage: {
                        inputTokens: 10,
                        outputTokens: 5,
                        totalTokens: 15,
                    },
                },
            ]);

            const requestOptions = fetchMock.mock.calls[0]?.[1];

            expect(
                JSON.parse(String(requestOptions?.body)),
            ).toMatchObject({
                stream: true,
            });
        });

        it("rejects streams without a completion event", async () => {
            mockFetch().mockResolvedValue(
                createStreamingResponse([
                    {
                        ...createChatResponse(),
                        done: false,
                    },
                ]),
            );

            await expect(
                collectEvents(
                    createProvider().streamChat(chatRequest),
                ),
            ).rejects.toMatchObject({
                code: "INVALID_RESPONSE",
            });
        });

        it("normalizes errors occurring during generation", async () => {
            mockFetch().mockResolvedValue(
                createStreamingResponse([
                    { error: "Inference failed" },
                ]),
            );

            await expect(
                collectEvents(
                    createProvider().streamChat(chatRequest),
                ),
            ).rejects.toMatchObject({
                code: "INFERENCE_FAILED",
            });
        });

        it("releases resources when consumers stop reading", async () => {
            let cancelled = false;

            const body = new ReadableStream<Uint8Array>({
                start(controller) {
                    controller.enqueue(
                        new TextEncoder().encode(
                            JSON.stringify({
                                ...createChatResponse(),
                                done: false,
                            }) + "\n",
                        ),
                    );
                },

                cancel() {
                    cancelled = true;
                },
            });

            mockFetch().mockResolvedValue(
                new Response(body),
            );

            for await (const event of createProvider()
                .streamChat(chatRequest)) {
                expect(event.type).toBe("text_delta");
                break;
            }

            expect(cancelled).toBe(true);
            expect(body.locked).toBe(false);
        });
    });

    describe("Request lifecycle integration", () => {
        it("rejects requests cancelled before execution", async () => {
            const fetchMock = mockFetch();
            const controller = new AbortController();

            controller.abort();

            await expect(
                createProvider().chat({
                    ...chatRequest,
                    signal: controller.signal,
                }),
            ).rejects.toMatchObject({
                code: "REQUEST_CANCELLED",
            });

            expect(fetchMock).not.toHaveBeenCalled();
        });

        it("cancels an active streaming request", async () => {
            const controller = new AbortController();

            mockFetch().mockResolvedValue(
                new Response(
                    new ReadableStream<Uint8Array>(),
                ),
            );

            const result = collectEvents(
                createProvider().streamChat({
                    ...chatRequest,
                    signal: controller.signal,
                }),
            );

            controller.abort();

            await expect(result).rejects.toMatchObject({
                code: "REQUEST_CANCELLED",
            });
        });

        it("enforces inference deadlines", async () => {
            vi.useFakeTimers();

            mockFetch().mockImplementation(
                (_input, options) => new Promise<Response>(
                    (_resolve, reject) => {
                        const signal = options?.signal;

                        signal?.addEventListener(
                            "abort",
                            () => reject(signal.reason),
                            { once: true },
                        );
                    },
                ),
            );

            const result = createProvider(100).chat(chatRequest);

            const assertion = expect(result).rejects.toMatchObject({
                code: "REQUEST_TIMEOUT",
                retryable: true,
            });

            await vi.advanceTimersByTimeAsync(100);

            await assertion;
        });
    });
});
