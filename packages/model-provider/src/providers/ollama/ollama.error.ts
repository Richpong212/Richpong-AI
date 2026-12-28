import {
    ProviderError,
} from "../../errors/provider.error.js";

import type {
    ProviderErrorCode,
} from "../../errors/provider.error.js";

export function mapHttpError(
    statusCode: number,
): ProviderError {
    let code: ProviderErrorCode;
    let retryable = false;

    switch (statusCode) {
        case 400:
        case 422:
            code = "INVALID_REQUEST";
            break;

        case 401:
        case 403:
            code = "AUTHENTICATION_FAILED";
            break;

        case 404:
            code = "MODEL_NOT_FOUND";
            break;

        case 408:
        case 504:
            code = "REQUEST_TIMEOUT";
            retryable = true;
            break;

        case 429:
            code = "RATE_LIMITED";
            retryable = true;
            break;

        case 502:
        case 503:
            code = "PROVIDER_UNAVAILABLE";
            retryable = true;
            break;

        default:
            code = "INFERENCE_FAILED";
    }

    return new ProviderError({
        provider: "ollama",
        code,
        statusCode,
        retryable,
        message: `Ollama returned HTTP status ${statusCode}.`,
    });
}
