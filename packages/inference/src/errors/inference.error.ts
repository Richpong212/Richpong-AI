export type InferenceErrorCode =
    | "INVALID_CONFIGURATION"
    | "PROVIDER_ALREADY_REGISTERED"
    | "PROVIDER_NOT_FOUND"
    | "MODEL_NOT_FOUND";

export class InferenceError extends Error {
    constructor(
        readonly code: InferenceErrorCode,
        message: string,
    ) {
        super(message);

        this.name = "InferenceError";
    }
}
