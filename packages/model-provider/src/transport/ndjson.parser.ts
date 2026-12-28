import {
    ProviderError,
} from "../errors/provider.error.js";

export interface NdjsonParserOptions {
    readonly provider: string;
    readonly signal?: AbortSignal;
    readonly maxLineLength?: number;
}

/**
 * Parses NDJSON independently of network chunk boundaries.
 *
 * The reader is released even when the consumer stops
 * iterating before the upstream response has completed.
 */
export async function* parseNdjsonStream(
    body: ReadableStream<Uint8Array>,
    options: NdjsonParserOptions,
): AsyncGenerator<unknown> {
    const reader = body.getReader();
    const decoder = new TextDecoder("utf-8", {
        fatal: true,
    });

    const maxLineLength = options.maxLineLength ?? 1_048_576;

    let buffer = "";
    let streamCompleted = false;

    function parseLine(line: string): unknown {
        if (line.length > maxLineLength) {
            throw new ProviderError({
                provider: options.provider,
                code: "INVALID_RESPONSE",
                message: "NDJSON record exceeded the allowed size.",
            });
        }

        try {
            return JSON.parse(line) as unknown;
        } catch (cause) {
            throw new ProviderError({
                provider: options.provider,
                code: "INVALID_RESPONSE",
                message: "Provider returned malformed NDJSON.",
                cause,
            });
        }
    }

    function decode(
        value?: Uint8Array,
        streaming = false,
    ): string {
        try {
            return decoder.decode(value, {
                stream: streaming,
            });
        } catch (cause) {
            throw new ProviderError({
                provider: options.provider,
                code: "INVALID_RESPONSE",
                message: "Provider returned invalid UTF-8 data.",
                cause,
            });
        }
    }

    function cancelReader(): void {
        void reader.cancel(options.signal?.reason)
            .catch(() => undefined);
    }

    options.signal?.addEventListener(
        "abort",
        cancelReader,
        { once: true },
    );

    try {
        while (true) {
            options.signal?.throwIfAborted();

            const { done, value } = await reader.read();

            options.signal?.throwIfAborted();

            if (done) {
                streamCompleted = true;
                buffer += decode();
                break;
            }

            // Preserve incomplete UTF-8 characters between chunks.
            buffer += decode(value, true);

            let newlineIndex = buffer.indexOf("\n");

            while (newlineIndex !== -1) {
                const line = buffer
                    .slice(0, newlineIndex)
                    .trim();

                buffer = buffer.slice(newlineIndex + 1);

                if (line.length > 0) {
                    options.signal?.throwIfAborted();
                    yield parseLine(line);
                }

                newlineIndex = buffer.indexOf("\n");
            }

            // Prevent an unterminated record from growing indefinitely.
            if (buffer.length > maxLineLength) {
                throw new ProviderError({
                    provider: options.provider,
                    code: "INVALID_RESPONSE",
                    message: "NDJSON buffer exceeded the allowed size.",
                });
            }
        }

        // Some providers omit the final newline.
        const remainingLine = buffer.trim();

        if (remainingLine.length > 0) {
            options.signal?.throwIfAborted();
            yield parseLine(remainingLine);
        }
    } finally {
        options.signal?.removeEventListener(
            "abort",
            cancelReader,
        );

        try {
            if (!streamCompleted) {
                await reader.cancel().catch(() => undefined);
            }
        } finally {
            reader.releaseLock();
        }
    }
}
