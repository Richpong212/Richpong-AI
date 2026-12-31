export type ModelAvailabilityStatus =
    | "available"
    | "model_missing"
    | "provider_unavailable";

export interface ModelAvailability {
    readonly id: string;

    readonly provider: string;

    readonly status: ModelAvailabilityStatus;
}

export interface InferenceAvailability {
    readonly status:
        | "ready"
        | "degraded"
        | "not_ready";

    readonly models: readonly ModelAvailability[];
}
