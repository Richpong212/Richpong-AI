/**
 * Stable error codes shared across inference providers.
 * The HTTP API will translate these into appropriate responses.
 */
export type ProviderErrorCode =
    | "INVALID_REQUEST"
    | "AUTHENTICATION_FAILED"
    | "MODEL_NOT_FOUND"
    | "UNSUPPORTED_CAPABILITY"
    | "RATE_LIMITED"
    | "PROVIDER_UNAVAILABLE"
    | "REQUEST_TIMEOUT"
    | "REQUEST_CANCELLED"
    | "INVALID_RESPONSE"
    | "INFERENCE_FAILED";

export interface ProviderErrorOptions {
    readonly provider: string;
    readonly code: ProviderErrorCode;
    readonly message: string;
    readonly retryable?: boolean;
    readonly statusCode?: number;
    readonly cause?: unknown;
}

export class ProviderError extends Error {
    readonly provider: string;
    readonly code: ProviderErrorCode;
    readonly retryable: boolean;
    readonly statusCode: number | undefined;

    constructor(options: ProviderErrorOptions) {
        super(options.message, {
            cause: options.cause,
        });

        this.name = "ProviderError";
        this.provider = options.provider;
        this.code = options.code;
        this.retryable = options.retryable ?? false;
        this.statusCode = options.statusCode;
    }
}
