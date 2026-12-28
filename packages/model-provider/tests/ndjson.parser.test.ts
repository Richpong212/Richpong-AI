import {
    describe,
    expect,
    it,
} from "vitest";

import {
    parseNdjsonStream,
} from "../src/transport/ndjson.parser.js";

const encoder = new TextEncoder();

function createStream(
    chunks: readonly Uint8Array[],
): ReadableStream<Uint8Array> {
    return new ReadableStream({
        start(controller) {
            for (const chunk of chunks) {
                controller.enqueue(chunk);
            }

            controller.close();
        },
    });
}

async function collect(
    stream: AsyncIterable<unknown>,
): Promise<unknown[]> {
    const records: unknown[] = [];

    for await (const record of stream) {
        records.push(record);
    }

    return records;
}

describe("NDJSON stream parser", () => {
    it("parses multiple records in one network chunk", async () => {
        const stream = createStream([
            encoder.encode('{"value":1}\n{"value":2}\n'),
        ]);

        const records = await collect(
            parseNdjsonStream(stream, {
                provider: "test",
            }),
        );

        expect(records).toEqual([
            { value: 1 },
            { value: 2 },
        ]);
    });

    it("reassembles fragmented JSON records", async () => {
        const stream = createStream([
            encoder.encode('{"val'),
            encoder.encode('ue":'),
            encoder.encode('42}\n'),
        ]);

        const records = await collect(
            parseNdjsonStream(stream, {
                provider: "test",
            }),
        );

        expect(records).toEqual([
            { value: 42 },
        ]);
    });

    it("preserves UTF-8 characters split across chunks", async () => {
        const bytes = encoder.encode(
            '{"content":"Hello 🌍"}\n',
        );

        const chunks = Array.from(
            bytes,
            (byte) => Uint8Array.of(byte),
        );

        const records = await collect(
            parseNdjsonStream(createStream(chunks), {
                provider: "test",
            }),
        );

        expect(records).toEqual([
            { content: "Hello 🌍" },
        ]);
    });

    it("handles a final record without a newline", async () => {
        const stream = createStream([
            encoder.encode('{"done":true}'),
        ]);

        const records = await collect(
            parseNdjsonStream(stream, {
                provider: "test",
            }),
        );

        expect(records).toEqual([
            { done: true },
        ]);
    });

    it("ignores empty lines and supports CRLF", async () => {
        const stream = createStream([
            encoder.encode('\n\r\n{"value":1}\r\n\n'),
        ]);

        const records = await collect(
            parseNdjsonStream(stream, {
                provider: "test",
            }),
        );

        expect(records).toEqual([
            { value: 1 },
        ]);
    });

    it("rejects malformed JSON", async () => {
        const stream = createStream([
            encoder.encode('{"invalid":}\n'),
        ]);

        await expect(
            collect(
                parseNdjsonStream(stream, {
                    provider: "test",
                }),
            ),
        ).rejects.toMatchObject({
            code: "INVALID_RESPONSE",
        });
    });

    it("rejects oversized incomplete records", async () => {
        const stream = createStream([
            encoder.encode("x".repeat(100)),
        ]);

        await expect(
            collect(
                parseNdjsonStream(stream, {
                    provider: "test",
                    maxLineLength: 32,
                }),
            ),
        ).rejects.toMatchObject({
            code: "INVALID_RESPONSE",
        });
    });

    it("cancels the stream when the consumer stops reading", async () => {
        let cancelled = false;

        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(
                    encoder.encode('{"value":1}\n'),
                );
            },

            cancel() {
                cancelled = true;
            },
        });

        for await (const record of parseNdjsonStream(
            stream,
            { provider: "test" },
        )) {
            expect(record).toEqual({ value: 1 });
            break;
        }

        expect(cancelled).toBe(true);
        expect(stream.locked).toBe(false);
    });

    it("interrupts a pending read when cancelled", async () => {
        const caller = new AbortController();
        const stream = new ReadableStream<Uint8Array>();

        const result = collect(
            parseNdjsonStream(stream, {
                provider: "test",
                signal: caller.signal,
            }),
        );

        caller.abort(new Error("Cancelled"));

        await expect(result).rejects.toThrow("Cancelled");
        expect(stream.locked).toBe(false);
    });
});
