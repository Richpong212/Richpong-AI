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
