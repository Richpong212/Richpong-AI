import {
    describe,
    expect,
    it,
} from "vitest";

import {
    modelConfigurationSchema,
    parseModelConfiguration,
} from "../src/config/models.config.js";

function createConfiguration() {
    return {
        version: 1,

        providers: [
            {
                id: "ollama-local",
                type: "ollama",
            },
        ],

        models: [
            {
                id: "richpong-chat",
                provider: "ollama-local",
                model: "qwen3:8b",
            },
        ],
    };
}

describe("Model configuration", () => {
    it("parses YAML model configuration", () => {
        const configuration = parseModelConfiguration(`
version: 1
providers:
  - id: ollama-local
    type: ollama
models:
  - id: richpong-chat
    provider: ollama-local
    model: qwen3:8b
`);

        expect(configuration.models[0]).toEqual({
            id: "richpong-chat",
            provider: "ollama-local",
            model: "qwen3:8b",
        });
    });

    it("supports multiple models", () => {
        const configuration = createConfiguration();

        configuration.models.push({
            id: "richpong-pro",
            provider: "ollama-local",
            model: "qwen3:32b",
        });

        expect(
            modelConfigurationSchema.parse(
                configuration,
            ).models,
        ).toHaveLength(2);
    });

    it("supports multiple provider instances", () => {
        const configuration = createConfiguration();

        configuration.providers.push({
            id: "ollama-remote",
            type: "ollama",
        });

        expect(
            modelConfigurationSchema.parse(
                configuration,
            ).providers,
        ).toHaveLength(2);
    });

    it("rejects duplicate provider identifiers", () => {
        const configuration = createConfiguration();

        configuration.providers.push({
            id: "ollama-local",
            type: "ollama",
        });

        expect(() =>
            modelConfigurationSchema.parse(configuration),
        ).toThrow();
    });

    it("rejects duplicate model identifiers", () => {
        const configuration = createConfiguration();

        configuration.models.push({
            id: "richpong-chat",
            provider: "ollama-local",
            model: "qwen3:4b",
        });

        expect(() =>
            modelConfigurationSchema.parse(configuration),
        ).toThrow();
    });

    it("rejects unknown provider references", () => {
        const configuration = createConfiguration();

        configuration.models[0]!.provider =
            "unknown-provider";

        expect(() =>
            modelConfigurationSchema.parse(configuration),
        ).toThrow();
    });

    it("rejects unsupported provider types", () => {
        const configuration = createConfiguration();

        configuration.providers[0]!.type =
            "unsupported-engine";

        expect(() =>
            modelConfigurationSchema.parse(configuration),
        ).toThrow();
    });

    it("rejects unsupported configuration versions", () => {
        const configuration = createConfiguration();

        configuration.version = 2;

        expect(() =>
            modelConfigurationSchema.parse(configuration),
        ).toThrow();
    });
});

describe("Model capability configuration", () => {
    it("accepts model capability metadata", () => {
        const configuration = parseModelConfiguration(`
version: 1
providers:
  - id: ollama-local
    type: ollama
models:
  - id: richpong-chat
    provider: ollama-local
    model: qwen3:8b
    description: General-purpose model
    contextWindow: 4096
    capabilities:
      chat: true
      streaming: true
      vision: false
`);

        expect(configuration.models[0]).toMatchObject({
            description: "General-purpose model",
            contextWindow: 4096,
            capabilities: {
                chat: true,
                streaming: true,
                vision: false,
            },
        });
    });

    it("rejects unknown capabilities", () => {
        expect(() => parseModelConfiguration(`
version: 1
providers:
  - id: ollama-local
    type: ollama
models:
  - id: richpong-chat
    provider: ollama-local
    model: qwen3:8b
    capabilities:
      unsupportedFeature: true
`)).toThrow();
    });

    it("rejects invalid context window sizes", () => {
        expect(() => parseModelConfiguration(`
version: 1
providers:
  - id: ollama-local
    type: ollama
models:
  - id: richpong-chat
    provider: ollama-local
    model: qwen3:8b
    contextWindow: -4096
`)).toThrow();
    });
});
