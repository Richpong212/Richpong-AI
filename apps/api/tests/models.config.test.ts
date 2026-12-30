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
