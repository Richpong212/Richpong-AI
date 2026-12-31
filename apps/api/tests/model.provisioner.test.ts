import {
    describe,
    expect,
    it,
} from "vitest";

import {
    parseModelConfiguration,
} from "../src/config/models.config.js";

import {
    createProvisioningPlan,
    findMissingModels,
} from "../src/provisioning/model.provisioner.js";

describe("Model provisioning", () => {
    const configuration = parseModelConfiguration(`
version: 1
providers:
  - id: ollama-local
    type: ollama
    provision: true

  - id: ollama-remote
    type: ollama
    baseUrl: http://remote-server:11434

models:
  - id: richpong-chat
    provider: ollama-local
    model: qwen3:8b

  - id: richpong-assistant
    provider: ollama-local
    model: qwen3:8b

  - id: richpong-pro
    provider: ollama-remote
    model: qwen3:32b
`);

    it("provisions only explicitly enabled providers", () => {
        const plan = createProvisioningPlan(
            configuration,
            "http://ollama:11434",
        );

        expect(plan).toHaveLength(1);
        expect(plan[0]?.provider).toBe("ollama-local");
    });

    it("deduplicates underlying models", () => {
        const plan = createProvisioningPlan(
            configuration,
            "http://ollama:11434",
        );

        expect(plan[0]?.models).toEqual([
            "qwen3:8b",
        ]);
    });

    it("inherits the deployment endpoint", () => {
        const plan = createProvisioningPlan(
            configuration,
            "http://ollama:11434/",
        );

        expect(plan[0]?.baseUrl).toBe(
            "http://ollama:11434",
        );
    });

    it("identifies missing models", () => {
        expect(
            findMissingModels(
                ["qwen3:8b", "qwen3:32b"],
                ["qwen3:8b"],
            ),
        ).toEqual(["qwen3:32b"]);
    });

    it("skips models that are already installed", () => {
        expect(
            findMissingModels(
                ["qwen3:8b"],
                ["qwen3:8b"],
            ),
        ).toEqual([]);
    });

    it("does not remove unrelated installed models", () => {
        expect(
            findMissingModels(
                ["qwen3:8b"],
                ["qwen3:8b", "deepseek-r1:8b"],
            ),
        ).toEqual([]);
    });
});
