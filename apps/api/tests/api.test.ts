import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type {
    FastifyInstance,
} from "fastify";

import {
    ProviderError,
} from "@richpong-ai/model-provider";

import type {
    ModelProvider,
    ChatRequest,
    ChatResponse,
    ChatStreamEvent,
} from "@richpong-ai/model-provider";

import {
    InferenceService,
    ProviderRegistry,
    ModelRegistry,
} from "@richpong-ai/inference";

import {
    createApplication,
} from "../src/app.js";

import {
    loadEnvironment,
} from "../src/config/environment.config.js";

let application: FastifyInstance | undefined;

function createTestApplication() {
    const configuration = loadEnvironment({
        NODE_ENV: "test",
    });

    const provider = {
        name: "ollama",

        listModels: vi.fn(async () => [
            {
                id: "qwen3:8b",
                provider: "ollama",
            },
        ]),

        chat: vi.fn(
            async (
                request: ChatRequest,
            ): Promise<ChatResponse> => ({
                model: request.model,
                content: "Hello from Richpong AI.",
                finishReason: "stop",
            }),
        ),

        streamChat: vi.fn(
            async function* (): AsyncIterable<ChatStreamEvent> {
                yield {
                    type: "completion",
                    model: "qwen3:8b",
                    finishReason: "stop",
                };
            },
        ),
    } satisfies ModelProvider;

    const providers = new ProviderRegistry();

    providers.register(provider);

    const models = new ModelRegistry(providers);

    models.register({
        id: "richpong-chat",
        provider: "ollama",
        model: "qwen3:8b",
    });

    const service = new InferenceService(
        providers,
        models,
    );

    application = createApplication(
        configuration,
        service,
    );

    return {
        application,
        provider,
    };
}

const validRequest = {
    model: "richpong-chat",
    messages: [
        {
            role: "user",
            content: "Hello",
        },
    ],
};

describe("Richpong AI HTTP API", () => {
    afterEach(async () => {
        await application?.close();

        application = undefined;
    });

    it("reports application liveness", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "GET",
            url: "/health/live",
        });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            status: "ok",
        });
    });

    it("reports readiness when the model is available", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "GET",
            url: "/health/ready",
        });

        expect(response.statusCode).toBe(200);
    });

    it("reports unavailable models as not ready", async () => {
        const { application, provider } =
            createTestApplication();

        provider.listModels.mockResolvedValue([]);

        const response = await application.inject({
            method: "GET",
            url: "/health/ready",
        });

        expect(response.statusCode).toBe(503);
    });

    it("lists configured public models", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "GET",
            url: "/api/v1/models",
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            data: [
                {
                    id: "richpong-chat",
                    provider: "ollama",
                },
            ],
        });
    });

    it("executes inference through the service", async () => {
        const { application, provider } =
            createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: validRequest,
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            model: "richpong-chat",
            content: "Hello from Richpong AI.",
            finishReason: "stop",
        });

        expect(provider.chat).toHaveBeenCalledWith(
            expect.objectContaining({
                model: "qwen3:8b",
            }),
        );
    });

    it("rejects invalid request bodies", async () => {
        const { application, provider } =
            createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: {
                model: "",
                messages: [],
            },
        });

        expect(response.statusCode).toBe(400);

        expect(provider.chat).not.toHaveBeenCalled();
    });

    it("rejects unsupported generation options", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: {
                ...validRequest,
                options: {
                    unsupportedOption: true,
                },
            },
        });

        expect(response.statusCode).toBe(400);
    });

    it("returns 404 for unknown public models", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: {
                ...validRequest,
                model: "unknown-model",
            },
        });

        expect(response.statusCode).toBe(404);

        expect(response.json().error.code)
            .toBe("MODEL_NOT_FOUND");
    });

    it("maps inference timeouts to HTTP 504", async () => {
        const { application, provider } =
            createTestApplication();

        provider.chat.mockRejectedValue(
            new ProviderError({
                provider: "ollama",
                code: "REQUEST_TIMEOUT",
                message: "Internal timeout information.",
                retryable: true,
            }),
        );

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: validRequest,
        });

        expect(response.statusCode).toBe(504);

        expect(response.json().error.code)
            .toBe("REQUEST_TIMEOUT");

        expect(response.body)
            .not.toContain("Internal timeout information.");
    });

    it("does not expose unexpected internal errors", async () => {
        const { application, provider } =
            createTestApplication();

        provider.chat.mockRejectedValue(
            new Error("Private internal information"),
        );

        const response = await application.inject({
            method: "POST",
            url: "/api/v1/chat",
            payload: validRequest,
        });

        expect(response.statusCode).toBe(500);

        expect(response.body)
            .not.toContain("Private internal information");
    });
});

describe("OpenAI compatibility API", () => {
    afterEach(async () => {
        await application?.close();
        application = undefined;
    });

    it("returns OpenAI-compatible model discovery", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "GET",
            url: "/v1/models",
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toMatchObject({
            object: "list",
            data: [
                {
                    id: "richpong-chat",
                    object: "model",
                    owned_by: "richpong-ai",
                },
            ],
        });
    });

    it("returns OpenAI-compatible chat completions", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/v1/chat/completions",
            payload: validRequest,
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toMatchObject({
            id: expect.stringMatching(/^chatcmpl-/),
            object: "chat.completion",
            created: expect.any(Number),
            model: "richpong-chat",

            choices: [
                {
                    index: 0,
                    message: {
                        role: "assistant",
                        content: "Hello from Richpong AI.",
                    },
                    finish_reason: "stop",
                },
            ],
        });
    });

    it("maps OpenAI generation parameters", async () => {
        const { application, provider } =
            createTestApplication();

        await application.inject({
            method: "POST",
            url: "/v1/chat/completions",

            payload: {
                ...validRequest,
                temperature: 0.2,
                max_completion_tokens: 100,
                top_p: 0.9,
                stop: "END",
            },
        });

        expect(provider.chat).toHaveBeenCalledWith(
            expect.objectContaining({
                model: "qwen3:8b",

                options: {
                    temperature: 0.2,
                    maxTokens: 100,
                    topP: 0.9,
                    stopSequences: ["END"],
                },
            }),
        );
    });

    it("rejects conflicting token limits", async () => {
        const { application, provider } =
            createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/v1/chat/completions",

            payload: {
                ...validRequest,
                max_tokens: 100,
                max_completion_tokens: 200,
            },
        });

        expect(response.statusCode).toBe(400);
        expect(provider.chat).not.toHaveBeenCalled();
    });

    it("returns OpenAI-compatible model errors", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/v1/chat/completions",

            payload: {
                ...validRequest,
                model: "unknown-model",
            },
        });

        expect(response.statusCode).toBe(404);

        expect(response.json()).toMatchObject({
            error: {
                code: "model_not_found",
                type: "invalid_request_error",
            },
        });
    });

    it("streams text, completion and usage events", async () => {
        const { application, provider } =
            createTestApplication();

        provider.streamChat.mockImplementation(
            async function* (): AsyncIterable<ChatStreamEvent> {
                yield {
                    type: "text_delta",
                    content: "Hello",
                };

                yield {
                    type: "text_delta",
                    content: " world",
                };

                yield {
                    type: "completion",
                    model: "qwen3:8b",
                    finishReason: "stop",

                    usage: {
                        inputTokens: 10,
                        outputTokens: 2,
                        totalTokens: 12,
                    },
                };
            },
        );

        const response = await application.inject({
            method: "POST",
            url: "/v1/chat/completions",

            payload: {
                ...validRequest,
                stream: true,

                stream_options: {
                    include_usage: true,
                },
            },
        });

        expect(response.statusCode).toBe(200);

        expect(response.headers["content-type"])
            .toContain("text/event-stream");

        const events = response.body
            .split("\n\n")
            .filter((event) => event.startsWith("data: "))
            .map((event) => event.slice(6));

        expect(events.at(-1)).toBe("[DONE]");

        const chunks = events
            .slice(0, -1)
            .map((event) => JSON.parse(event));

        expect(chunks).toHaveLength(5);

        expect(chunks[0].choices[0].delta.role)
            .toBe("assistant");

        expect(chunks[1].choices[0].delta.content)
            .toBe("Hello");

        expect(chunks[2].choices[0].delta.content)
            .toBe(" world");

        expect(chunks[3].choices[0].finish_reason)
            .toBe("stop");

        expect(chunks[4]).toMatchObject({
            choices: [],

            usage: {
                prompt_tokens: 10,
                completion_tokens: 2,
                total_tokens: 12,
            },
        });

        expect(
            new Set(chunks.map((chunk) => chunk.id)).size,
        ).toBe(1);

        expect(
            chunks.every(
                (chunk) => chunk.model === "richpong-chat",
            ),
        ).toBe(true);
    });

    it("returns HTTP errors before streaming begins", async () => {
        const { application } = createTestApplication();

        const response = await application.inject({
            method: "POST",
            url: "/v1/chat/completions",

            payload: {
                ...validRequest,
                model: "unknown-model",
                stream: true,
            },
        });

        expect(response.statusCode).toBe(404);

        expect(response.json().error.code)
            .toBe("model_not_found");
    });
});
