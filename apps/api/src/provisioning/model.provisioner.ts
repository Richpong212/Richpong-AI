import type {
    ModelConfiguration,
} from "../config/models.config.js";

export interface ProvisioningTarget {
    readonly provider: string;
    readonly baseUrl: string;
    readonly models: readonly string[];
}

export function createProvisioningPlan(
    configuration: ModelConfiguration,
    defaultBaseUrl: string,
): readonly ProvisioningTarget[] {
    return configuration.providers
        .filter((provider) => provider.provision === true)
        .map((provider) => ({
            provider: provider.id,

            baseUrl: (
                provider.baseUrl ?? defaultBaseUrl
            ).replace(/\/+$/, ""),

            // Multiple public aliases may reference
            // the same underlying model.
            models: [
                ...new Set(
                    configuration.models
                        .filter((model) =>
                            model.provider === provider.id,
                        )
                        .map((model) => model.model),
                ),
            ],
        }))
        .filter((target) => target.models.length > 0);
}

export function findMissingModels(
    requiredModels: readonly string[],
    installedModels: readonly string[],
): readonly string[] {
    const installed = new Set(installedModels);

    return requiredModels.filter(
        (model) => !installed.has(model),
    );
}

export async function provisionModels(
    target: ProvisioningTarget,
): Promise<void> {
    const endpoint = new URL(target.baseUrl);

    if (
        !["http:", "https:"].includes(endpoint.protocol) ||
        endpoint.username ||
        endpoint.password ||
        endpoint.search ||
        endpoint.hash
    ) {
        throw new Error(
            `Invalid endpoint for ${target.provider}.`,
        );
    }

    const response = await fetch(
        `${target.baseUrl}/api/tags`,
        {
            signal: AbortSignal.timeout(10_000),
            redirect: "error",
        },
    );

    if (!response.ok) {
        throw new Error(
            `Model discovery failed for ${target.provider}: ` +
            `HTTP ${response.status}`,
        );
    }

    const inventory = await response.json() as {
        models?: { name: string }[];
    };

    if (
        !Array.isArray(inventory.models) ||
        !inventory.models.every(
            (model) =>
                model !== null &&
                typeof model.name === "string",
        )
    ) {
        throw new Error("Invalid model inventory response.");
    }

    const missingModels = findMissingModels(
        target.models,
        inventory.models.map((model) => model.name),
    );

    if (missingModels.length === 0) {
        console.log(
            `[${target.provider}] All required models installed.`,
        );

        return;
    }

    // Sequential downloads avoid unnecessary contention
    // for network bandwidth and persistent storage.
    for (const model of missingModels) {
        console.log(
            `[${target.provider}] Downloading ${model}...`,
        );

        const pullResponse = await fetch(
            `${target.baseUrl}/api/pull`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                body: JSON.stringify({
                    model,
                    stream: false,
                }),

                signal: AbortSignal.timeout(
                    6 * 60 * 60 * 1000,
                ),

                redirect: "error",
            },
        );

        if (!pullResponse.ok) {
            throw new Error(
                `Failed to download ${model}: ` +
                `HTTP ${pullResponse.status}`,
            );
        }

        const result = await pullResponse.json() as {
            status?: string;
        };

        if (result?.status !== "success") {
            throw new Error(
                `Model provisioning did not complete: ${model}`,
            );
        }

        console.log(
            `[${target.provider}] Installed ${model}.`,
        );
    }
}
