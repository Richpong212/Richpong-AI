import { z } from "zod";

const environmentSchema = z.object({
    MODEL_CONFIG_PATH: z.string().trim().min(1).optional(),

    NODE_ENV: z.enum([
        "development",
        "test",
        "production",
    ]).default("development"),

    API_HOST: z.string().min(1).default("127.0.0.1"),

    API_PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .default(8080),

    OLLAMA_BASE_URL: z.url()
        .default("http://127.0.0.1:11434"),

    OLLAMA_MODEL: z.string()
        .trim()
        .min(1)
        .default("qwen3:8b"),

    PUBLIC_MODEL_ID: z.string()
        .trim()
        .min(1)
        .default("richpong-chat"),

    INFERENCE_TIMEOUT_MS: z.coerce.number()
        .int()
        .positive()
        .max(2_147_483_647)
        .default(180_000),
});

export type EnvironmentConfig = z.infer<
    typeof environmentSchema
>;

export function loadEnvironment(
    environment: NodeJS.ProcessEnv = process.env,
): EnvironmentConfig {
    return environmentSchema.parse(environment);
}
