import { z } from "zod";

export const openAIChatRequestSchema = z.strictObject({
    model: z.string().trim().min(1).max(256),

    messages: z.array(
        z.strictObject({
            role: z.enum([
                "system",
                "user",
                "assistant",
            ]),

            content: z.string().max(100_000),
        }),
    ).min(1).max(256),

    temperature: z.number()
        .min(0)
        .max(2)
        .optional(),

    max_tokens: z.number()
        .int()
        .positive()
        .max(32768)
        .optional(),

    max_completion_tokens: z.number()
        .int()
        .positive()
        .max(32768)
        .optional(),

    top_p: z.number()
        .min(0)
        .max(1)
        .optional(),

    stop: z.union([
        z.string().min(1).max(256),
        z.array(
            z.string().min(1).max(256),
        ).max(4),
    ]).optional(),

    stream: z.boolean().default(false),

    stream_options: z.strictObject({
        include_usage: z.boolean().default(false),
    }).optional(),

}).superRefine((request, context) => {
    if (
        request.max_tokens !== undefined &&
        request.max_completion_tokens !== undefined
    ) {
        context.addIssue({
            code: "custom",
            path: ["max_completion_tokens"],
            message: "Specify only one token limit.",
        });
    }

    if (request.stream_options && !request.stream) {
        context.addIssue({
            code: "custom",
            path: ["stream_options"],
            message: "Stream options require streaming.",
        });
    }
});

export type OpenAIChatRequest = z.infer<
    typeof openAIChatRequestSchema
>;
