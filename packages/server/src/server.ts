import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { jobService } from "./container/container.js";
import { ensureIndexes } from "./db/indexes.js";
import { closeMongo, connectToMongo } from "./db/mongo.js";
import { apiRoutes } from "./routes/api-routes.js";
import { logger } from "./utils/logger.js";

async function main(): Promise<void> {
  await connectToMongo();
  logger.info("Connected to MongoDB");
  await ensureIndexes();
  await jobService.failUnfinished();

  const server = createApp(apiRoutes, env.CLIENT_ORIGIN).listen(env.PORT, () => {
    logger.info(`Server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string): void => {
    logger.info(`${signal} received, shutting down...`);
    server.close(() => {
      closeMongo()
        .then(() => process.exit(0))
        .catch((err: unknown) => {
          logger.error({ err }, "Error while closing MongoDB");
          process.exit(1);
        });
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err: unknown) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
