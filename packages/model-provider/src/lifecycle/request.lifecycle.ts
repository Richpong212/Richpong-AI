import { ProviderError } from "../errors/provider.error.js";

export interface RequestLifecycleOptions {
    readonly provider: string;
    readonly timeoutMs: number;
    readonly signal?: AbortSignal;
}

export interface RequestLifecycle {
    readonly signal: AbortSignal;

    throwIfAborted(): void;

    dispose(): void;
}

/**
 * Combines caller cancellation and a request deadline into
 * one signal that can be passed to the underlying transport.
 */
export function createRequestLifecycle(
    options: RequestLifecycleOptions,
): RequestLifecycle {
    if (
        !Number.isSafeInteger(options.timeoutMs) ||
        options.timeoutMs <= 0 ||
        options.timeoutMs > 2_147_483_647
    ) {
        throw new ProviderError({
            provider: options.provider,
            code: "INVALID_REQUEST",
            message: "Request timeout must be a valid positive integer.",
        });
    }

    const controller = new AbortController();
    const callerSignal = options.signal;

    function cancelRequest(): void {
        controller.abort(
            new ProviderError({
                provider: options.provider,
                code: "REQUEST_CANCELLED",
                message: "The inference request was cancelled.",
                cause: callerSignal?.reason,
            }),
        );
    }

    if (callerSignal?.aborted) {
        cancelRequest();
    } else {
        callerSignal?.addEventListener(
            "abort",
            cancelRequest,
            { once: true },
        );
    }

    const timeout = setTimeout(() => {
        controller.abort(
            new ProviderError({
                provider: options.provider,
                code: "REQUEST_TIMEOUT",
                message: "The inference request exceeded its deadline.",
                retryable: true,
            }),
        );
    }, options.timeoutMs);

    // The deadline alone should not keep the Node.js process alive.
    timeout.unref();

    return {
        signal: controller.signal,

        throwIfAborted(): void {
            controller.signal.throwIfAborted();
        },

        dispose(): void {
            clearTimeout(timeout);

            callerSignal?.removeEventListener(
                "abort",
                cancelRequest,
            );
        },
    };
}
