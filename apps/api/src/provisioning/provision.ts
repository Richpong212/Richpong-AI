import {
    loadEnvironment,
} from "../config/environment.config.js";

import {
    loadModelConfiguration,
} from "../config/models.config.js";

import {
    createProvisioningPlan,
    provisionModels,
} from "./model.provisioner.js";

async function main(): Promise<void> {
    const environment = loadEnvironment();

    const configuration = loadModelConfiguration(
        environment.MODEL_CONFIG_PATH ??
        "config/models.yaml",
    );

    const provisioningPlan = createProvisioningPlan(
        configuration,
        environment.OLLAMA_BASE_URL,
    );

    if (provisioningPlan.length === 0) {
        console.log(
            "No providers configured for automatic provisioning.",
        );

        return;
    }

    for (const target of provisioningPlan) {
        await provisionModels(target);
    }

    console.log("Model provisioning completed.");
}

main().catch((error: unknown) => {
    console.error("Model provisioning failed:", error);
    process.exitCode = 1;
});
