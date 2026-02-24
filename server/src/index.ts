import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { config, validateConfig } from "./lib/config.js";
import { prisma } from "./lib/prisma.js";
import { authRoutes } from "./routes/auth.js";
import { repoRoutes } from "./routes/repos.js";
import { feedRoutes } from "./routes/feed.js";
import { suggestionRoutes } from "./routes/suggestions.js";
import { generateRoutes } from "./routes/generate.js";

async function main() {
  validateConfig();

  const app = Fastify({
    logger: {
      level: "info",
      transport: {
        target: "pino-pretty",
        options: { colorize: true },
      },
    },
  });

  // Plugins
  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(jwt, {
    secret: config.jwt.secret,
  });

  // Health check
  app.get("/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  // Register routes
  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(repoRoutes, { prefix: "/api/repos" });
  await app.register(feedRoutes, { prefix: "/api/feed" });
  await app.register(suggestionRoutes, { prefix: "/api/suggestions" });
  await app.register(generateRoutes, { prefix: "/api/generate" });

  // Graceful shutdown
  const signals: NodeJS.Signals[] = ["SIGINT", "SIGTERM"];
  for (const signal of signals) {
    process.on(signal, async () => {
      app.log.info(`Received ${signal}, shutting down...`);
      await app.close();
      await prisma.$disconnect();
      process.exit(0);
    });
  }

  // Start
  try {
    await app.listen({ port: config.port, host: config.host });
    app.log.info(`Server running on http://${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
