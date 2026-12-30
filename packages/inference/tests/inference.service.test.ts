import {
    describe,
    expect,
    it,
    vi,
} from "vitest";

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
} from "../src/index.js";

const request: ChatRequest = {
    model: "richpong-chat",
    messages: [
        {
            role: "user",
            content: "Hello",
        },
    ],
};

function createTestProvider() {
    return {
        name: "test-provider",

        listModels: vi.fn(async () => [
            {
                id: "internal-model",
                provider: "test-provider",
            },
        ]),

        chat: vi.fn(
            async (request: ChatRequest): Promise<ChatResponse> => ({
                model: request.model,
                content: "Hello from the inference service.",
                finishReason: "stop",
            }),
        ),

        streamChat: vi.fn(
            async function* (
                request: ChatRequest,
            ): AsyncIterable<ChatStreamEvent> {
                yield {
                    type: "text_delta",
                    content: "Hello",
                };

                yield {
                    type: "completion",
                    model: request.model,
                    finishReason: "stop",
                };
            },
        ),
    } satisfies ModelProvider;
}

function createTestEnvironment() {
    const provider = createTestProvider();

    const providers = new ProviderRegistry();

    providers.register(provider);

    const models = new ModelRegistry(providers);

    models.register({
        id: "richpong-chat",
        provider: provider.name,
        model: "internal-model",
    });

    const service = new InferenceService(
        providers,
        models,
    );

    return {
        provider,
        providers,
        models,
        service,
    };
}

describe("Inference service", () => {
    it("rejects duplicate provider registrations", () => {
        const { provider, providers } = createTestEnvironment();

        expect(() => providers.register(provider))
            .toThrow(
                'Provider "test-provider" is already registered.',
            );
    });

    it("rejects unknown providers", () => {
        const { providers } = createTestEnvironment();

        expect(() => providers.get("unknown"))
            .toThrow('Provider "unknown" is not registered.');
    });

    it("rejects routes targeting unregistered providers", () => {
        const { models } = createTestEnvironment();

        expect(() => models.register({
            id: "another-model",
            provider: "unknown",
            model: "internal-model",
        })).toThrow(
            'Provider "unknown" is not registered.',
        );
    });

    it("rejects duplicate model identifiers", () => {
        const { models } = createTestEnvironment();

        expect(() => models.register({
            id: "richpong-chat",
            provider: "test-provider",
            model: "another-model",
        })).toThrow(
            'Model "richpong-chat" is already registered.',
        );
    });

    it("lists configured public models", () => {
        const { service } = createTestEnvironment();

        expect(service.listModels()).toEqual([
            {
                id: "richpong-chat",
                provider: "test-provider",
            },
        ]);
    });

    it("discovers upstream models independently of public routes", async () => {
        const { service } = createTestEnvironment();

        await expect(
            service.discoverProviderModels("test-provider"),
        ).resolves.toEqual([
            {
                id: "internal-model",
                provider: "test-provider",
                upstreamModel: "internal-model",
            },
        ]);
    });

    it("routes inference to the configured upstream model", async () => {
        const { service, provider } = createTestEnvironment();

        const response = await service.chat(request);

        expect(provider.chat).toHaveBeenCalledWith({
            ...request,
            model: "internal-model",
        });

        expect(response.model).toBe("richpong-chat");
    });

    it("rejects unknown models without invoking inference", async () => {
        const { service, provider } = createTestEnvironment();

        await expect(service.chat({
            ...request,
            model: "unknown-model",
        })).rejects.toMatchObject({
            code: "MODEL_NOT_FOUND",
        });

        expect(provider.chat).not.toHaveBeenCalled();
    });

    it("preserves generation options and cancellation signals", async () => {
        const { service, provider } = createTestEnvironment();

        const controller = new AbortController();

        await service.chat({
            ...request,
            signal: controller.signal,
            options: {
                temperature: 0.2,
                maxTokens: 100,
            },
        });

        expect(provider.chat).toHaveBeenCalledWith({
            ...request,
            model: "internal-model",
            signal: controller.signal,
            options: {
                temperature: 0.2,
                maxTokens: 100,
            },
        });
    });

    it("normalizes streaming completion model identifiers", async () => {
        const { service, provider } = createTestEnvironment();

        const events: ChatStreamEvent[] = [];

        for await (const event of service.streamChat(request)) {
            events.push(event);
        }

        expect(provider.streamChat).toHaveBeenCalledWith({
            ...request,
            model: "internal-model",
        });

        expect(events).toEqual([
            {
                type: "text_delta",
                content: "Hello",
            },
            {
                type: "completion",
                model: "richpong-chat",
                finishReason: "stop",
            },
        ]);
    });

    it("preserves upstream inference failures", async () => {
        const { service, provider } = createTestEnvironment();

        const failure = new Error("Upstream inference failed");

        provider.chat.mockRejectedValue(failure);

        await expect(
            service.chat(request),
        ).rejects.toBe(failure);
    });
});
