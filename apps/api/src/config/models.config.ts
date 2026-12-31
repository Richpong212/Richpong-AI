import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";

const identifierSchema = z.string()
    .min(1)
    .max(128)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);

const providerSchema = z.strictObject({
    id: identifierSchema,

    type: z.literal("ollama"),

    provision: z.boolean().optional(),

    baseUrl: z.url().optional(),

    timeoutMs: z.number()
        .int()
        .positive()
        .max(2_147_483_647)
        .optional(),
});


const modelCapabilitiesSchema = z.strictObject({
    chat: z.boolean(),
    streaming: z.boolean(),
    embeddings: z.boolean(),
    toolCalling: z.boolean(),
    vision: z.boolean(),
    reasoning: z.boolean(),
}).partial();

const modelSchema = z.strictObject({
    description: z.string().trim().min(1).max(1024).optional(),

    contextWindow: z.number()
        .int()
        .positive()
        .max(2_147_483_647)
        .optional(),

    capabilities: modelCapabilitiesSchema.optional(),

    id: identifierSchema,

    provider: identifierSchema,

    model: z.string()
        .trim()
        .min(1)
        .max(256),
});

export const modelConfigurationSchema = z.strictObject({
    version: z.literal(1),

    providers: z.array(providerSchema).min(1),

    models: z.array(modelSchema).min(1),

}).superRefine((configuration, context) => {
    const providerIdentifiers = new Set<string>();
    const modelIdentifiers = new Set<string>();

    for (const [index, provider] of
        configuration.providers.entries()) {

        if (providerIdentifiers.has(provider.id)) {
            context.addIssue({
                code: "custom",
                path: ["providers", index, "id"],
                message: `Duplicate provider: ${provider.id}`,
            });
        }

        providerIdentifiers.add(provider.id);
    }

    for (const [index, model] of
        configuration.models.entries()) {

        if (modelIdentifiers.has(model.id)) {
            context.addIssue({
                code: "custom",
                path: ["models", index, "id"],
                message: `Duplicate model: ${model.id}`,
            });
        }

        if (!providerIdentifiers.has(model.provider)) {
            context.addIssue({
                code: "custom",
                path: ["models", index, "provider"],
                message: `Unknown provider: ${model.provider}`,
            });
        }

        modelIdentifiers.add(model.id);
    }
});

export type ModelConfiguration = z.infer<
    typeof modelConfigurationSchema
>;

export function parseModelConfiguration(
    content: string,
): ModelConfiguration {
    return modelConfigurationSchema.parse(
        parse(content),
    );
}

export function loadModelConfiguration(
    filePath: string,
): ModelConfiguration {
    const content = readFileSync(filePath, "utf8");

    return parseModelConfiguration(content);
}
