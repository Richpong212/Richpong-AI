import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    createRequestLifecycle,
} from "../src/lifecycle/request.lifecycle.js";

import {
    ProviderError,
} from "../src/errors/provider.error.js";

describe("Request lifecycle", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("starts with an active request signal", () => {
        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
        });

        try {
            expect(lifecycle.signal.aborted).toBe(false);
            expect(() => lifecycle.throwIfAborted()).not.toThrow();
        } finally {
            lifecycle.dispose();
        }
    });

    it("cancels inference when the caller aborts", () => {
        const caller = new AbortController();

        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
            signal: caller.signal,
        });

        try {
            caller.abort();

            expect(lifecycle.signal.aborted).toBe(true);

            expect(lifecycle.signal.reason).toMatchObject({
                code: "REQUEST_CANCELLED",
                retryable: false,
            });
        } finally {
            lifecycle.dispose();
        }
    });

    it("handles an already cancelled caller signal", () => {
        const caller = new AbortController();
        caller.abort();

        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
            signal: caller.signal,
        });

        try {
            expect(lifecycle.signal.aborted).toBe(true);

            expect(() => lifecycle.throwIfAborted())
                .toThrow(ProviderError);
        } finally {
            lifecycle.dispose();
        }
    });

    it("aborts inference when its deadline expires", () => {
        vi.useFakeTimers();

        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
        });

        try {
            vi.advanceTimersByTime(1000);

            expect(lifecycle.signal.aborted).toBe(true);

            expect(lifecycle.signal.reason).toMatchObject({
                code: "REQUEST_TIMEOUT",
                retryable: true,
            });
        } finally {
            lifecycle.dispose();
        }
    });

    it("preserves the first termination reason", () => {
        vi.useFakeTimers();

        const caller = new AbortController();

        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
            signal: caller.signal,
        });

        try {
            caller.abort();
            vi.advanceTimersByTime(1000);

            expect(lifecycle.signal.reason).toMatchObject({
                code: "REQUEST_CANCELLED",
            });
        } finally {
            lifecycle.dispose();
        }
    });

    it("releases timers and listeners when disposed", () => {
        vi.useFakeTimers();

        const caller = new AbortController();

        const lifecycle = createRequestLifecycle({
            provider: "test",
            timeoutMs: 1000,
            signal: caller.signal,
        });

        lifecycle.dispose();

        caller.abort();
        vi.advanceTimersByTime(2000);

        expect(lifecycle.signal.aborted).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([0, -1, NaN, Infinity, 1.5, 2_147_483_648])(
        "rejects invalid timeout values: %s",
        (timeoutMs) => {
            expect(() =>
                createRequestLifecycle({
                    provider: "test",
                    timeoutMs,
                }),
            ).toThrow(ProviderError);
        },
    );
});
