import {
    describe,
    expect,
    it,
    vi,
} from "vitest";

import type {
    ModelProvider,
    ChatStreamEvent,
} from "@richpong-ai/model-provider";

import {
    InferenceService,
    ModelRegistry,
    ProviderRegistry,
} from "../src/index.js";

function createProvider(
    name: string,
    installedModels: string[],
) {
    return {
        name,

        listModels: vi.fn(async () =>
            installedModels.map((id) => ({
                id,
                provider: name,
            })),
        ),

        chat: vi.fn(async () => {
            throw new Error("Not used in availability tests.");
        }),

        async *streamChat(): AsyncIterable<ChatStreamEvent> {
            throw new Error("Not used in availability tests.");
        },
    } satisfies ModelProvider;
}

function createInferenceEnvironment() {
    const providers = new ProviderRegistry();

    const localProvider = createProvider(
        "ollama-local",
        ["qwen3:8b"],
    );

    const remoteProvider = createProvider(
        "ollama-remote",
        ["qwen3:32b"],
    );

    providers.register(localProvider);
    providers.register(remoteProvider);

    const models = new ModelRegistry(providers);

    models.register({
        id: "richpong-chat",
        provider: "ollama-local",
        model: "qwen3:8b",
    });

    models.register({
        id: "richpong-pro",
        provider: "ollama-remote",
        model: "qwen3:32b",
    });

    return {
        models,
        localProvider,
        remoteProvider,

        service: new InferenceService(
            providers,
            models,
        ),
    };
}

describe("Inference availability", () => {
    it("reports ready when all models are available", async () => {
        const { service } =
            createInferenceEnvironment();

        const availability =
            await service.getAvailability();

        expect(availability.status).toBe("ready");

        expect(
            availability.models.every(
                (model) => model.status === "available",
            ),
        ).toBe(true);
    });

    it("reports degraded when one provider fails", async () => {
        const { service, remoteProvider } =
            createInferenceEnvironment();

        remoteProvider.listModels.mockRejectedValue(
            new Error("Connection refused"),
        );

        const availability =
            await service.getAvailability();

        expect(availability.status).toBe("degraded");

        expect(availability.models).toContainEqual({
            id: "richpong-pro",
            provider: "ollama-remote",
            status: "provider_unavailable",
        });
    });

    it("distinguishes missing models from failed providers", async () => {
        const { service, remoteProvider } =
            createInferenceEnvironment();

        remoteProvider.listModels.mockResolvedValue([]);

        const availability =
            await service.getAvailability();

        expect(availability.status).toBe("degraded");

        expect(availability.models).toContainEqual({
            id: "richpong-pro",
            provider: "ollama-remote",
            status: "model_missing",
        });
    });

    it("reports not ready when no models are available", async () => {
        const {
            service,
            localProvider,
            remoteProvider,
        } = createInferenceEnvironment();

        localProvider.listModels.mockResolvedValue([]);
        remoteProvider.listModels.mockResolvedValue([]);

        const availability =
            await service.getAvailability();

        expect(availability.status).toBe("not_ready");
    });

    it("queries each provider only once", async () => {
        const {
            service,
            models,
            localProvider,
        } = createInferenceEnvironment();

        models.register({
            id: "richpong-assistant",
            provider: "ollama-local",
            model: "qwen3:8b",
        });

        await service.getAvailability();

        expect(
            localProvider.listModels,
        ).toHaveBeenCalledTimes(1);
    });

    it("remains ready during partial availability", async () => {
        const { service, remoteProvider } =
            createInferenceEnvironment();

        remoteProvider.listModels.mockRejectedValue(
            new Error("Provider unavailable"),
        );

        expect(
            await service.checkModelAvailability(),
        ).toBe(true);
    });
});
