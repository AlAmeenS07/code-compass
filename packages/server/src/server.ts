import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { jobService } from "./container/container.js";
import { ensureIndexes } from "./db/indexes.js";
import { closeMongo, connectToMongo } from "./db/mongo.js";
import { apiRoutes } from "./routes/api-routes.js";

async function main(): Promise<void> {
  await connectToMongo();
  console.log("Connected to MongoDB");
  await ensureIndexes();
  await jobService.failUnfinished();

  const server = createApp(apiRoutes, env.CLIENT_ORIGIN).listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string): void => {
    console.log(`${signal} received, shutting down...`);
    server.close(() => {
      closeMongo()
        .then(() => process.exit(0))
        .catch((err: unknown) => {
          console.error("Error while closing MongoDB:", err);
          process.exit(1);
        });
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err: unknown) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
