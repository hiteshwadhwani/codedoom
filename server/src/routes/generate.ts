import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { authMiddleware } from "../lib/auth.js";
import { scanAndGenerate } from "../services/ai-engine.js";

export async function generateRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authMiddleware);

  // POST /api/generate — Trigger AI suggestion generation
  app.post("/", async (request, reply) => {
    const user = request.user!;

    // Check rate limit (10 min cooldown)
    const COOLDOWN_MS = 10 * 60 * 1000;
    const lastGeneration = await prisma.suggestion.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    if (lastGeneration) {
      const elapsed = Date.now() - lastGeneration.createdAt.getTime();
      if (elapsed < COOLDOWN_MS) {
        const remainingSeconds = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        return reply.code(429).send({
          error: "Rate limited",
          retryAfterSeconds: remainingSeconds,
          message: `Please wait ${Math.ceil(remainingSeconds / 60)} minutes before generating again`,
        });
      }
    }

    // Check user has active repos
    const activeRepos = await prisma.repo.findMany({
      where: { userId: user.id, active: true },
    });

    if (activeRepos.length === 0) {
      return reply.code(400).send({
        error: "No active repos",
        message: "Enable scanning on at least one repo first",
      });
    }

    // Generate suggestions (async-ish — we await but it's fine for now)
    try {
      const count = await scanAndGenerate(user.id, user.accessToken, activeRepos);
      return {
        count,
        message: `Generated ${count} new suggestions`,
      };
    } catch (err: any) {
      app.log.error("Generation error:", err);
      return reply.code(500).send({
        error: "Generation failed",
        details: err.message,
      });
    }
  });
}
