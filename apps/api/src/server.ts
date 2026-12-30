import {
    loadEnvironment,
} from "./config/environment.config.js";

import {
    createInferenceService,
} from "./bootstrap.js";

import {
    createApplication,
} from "./app.js";

async function main(): Promise<void> {
    const configuration = loadEnvironment();

    const inferenceService =
        createInferenceService(configuration);

    const application = createApplication(
        configuration,
        inferenceService,
    );

    let shuttingDown = false;

    async function shutdown(
        signal: string,
    ): Promise<void> {
        if (shuttingDown) {
            return;
        }

        shuttingDown = true;

        application.log.info(
            { signal },
            "Shutting down Richpong AI.",
        );

        try {
            await application.close();
        } catch (error) {
            application.log.error({ err: error });

            process.exitCode = 1;
        }
    }

    process.once("SIGINT", () => {
        void shutdown("SIGINT");
    });

    process.once("SIGTERM", () => {
        void shutdown("SIGTERM");
    });

    await application.listen({
        host: configuration.API_HOST,
        port: configuration.API_PORT,
    });
}

main().catch((error: unknown) => {
    console.error("Richpong AI startup failed:", error);

    process.exitCode = 1;
});
