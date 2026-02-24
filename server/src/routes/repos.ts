import { FastifyInstance } from "fastify";
import { Octokit } from "octokit";
import { prisma } from "../lib/prisma.js";
import { authMiddleware } from "../lib/auth.js";

export async function repoRoutes(app: FastifyInstance) {
  // All routes require authentication
  app.addHook("preHandler", authMiddleware);

  // GET /api/repos — Get user's repos (synced from GitHub)
  app.get("/", async (request) => {
    const repos = await prisma.repo.findMany({
      where: { userId: request.user!.id },
      orderBy: [{ active: "desc" }, { starCount: "desc" }],
    });

    return {
      repos: repos.map((r) => ({
        id: r.id,
        githubRepoId: r.githubRepoId,
        fullName: r.fullName,
        defaultBranch: r.defaultBranch,
        primaryLanguage: r.primaryLanguage,
        description: r.description,
        starCount: r.starCount,
        active: r.active,
        lastScannedAt: r.lastScannedAt?.toISOString() ?? null,
      })),
    };
  });

  // POST /api/repos/sync — Sync repos from GitHub
  app.post("/sync", async (request, reply) => {
    const user = request.user!;

    try {
      const octokit = new Octokit({ auth: user.accessToken });

      // Fetch all repos (paginated)
      const repos = await octokit.paginate(
        octokit.rest.repos.listForAuthenticatedUser,
        {
          sort: "updated",
          per_page: 100,
          type: "owner", // Only repos the user owns
        }
      );

      // Upsert each repo
      const upserted = await Promise.all(
        repos.map((repo) =>
          prisma.repo.upsert({
            where: {
              userId_githubRepoId: {
                userId: user.id,
                githubRepoId: repo.id,
              },
            },
            update: {
              fullName: repo.full_name,
              defaultBranch: repo.default_branch || "main",
              primaryLanguage: repo.language,
              description: repo.description,
              starCount: repo.stargazers_count || 0,
            },
            create: {
              userId: user.id,
              githubRepoId: repo.id,
              fullName: repo.full_name,
              defaultBranch: repo.default_branch || "main",
              primaryLanguage: repo.language,
              description: repo.description,
              starCount: repo.stargazers_count || 0,
              active: false,
            },
          })
        )
      );

      return {
        synced: upserted.length,
        repos: upserted.map((r) => ({
          id: r.id,
          githubRepoId: r.githubRepoId,
          fullName: r.fullName,
          defaultBranch: r.defaultBranch,
          primaryLanguage: r.primaryLanguage,
          description: r.description,
          starCount: r.starCount,
          active: r.active,
          lastScannedAt: r.lastScannedAt?.toISOString() ?? null,
        })),
      };
    } catch (err) {
      request.server.log.error("Repo sync error:", err);
      return reply.code(500).send({ error: "Failed to sync repos from GitHub" });
    }
  });

  // PATCH /api/repos/:id/toggle — Toggle scanning for a repo
  app.patch<{
    Params: { id: string };
    Body: { active: boolean };
  }>("/:id/toggle", async (request, reply) => {
    const { id } = request.params;
    const { active } = request.body;

    const repo = await prisma.repo.findFirst({
      where: { id, userId: request.user!.id },
    });

    if (!repo) {
      return reply.code(404).send({ error: "Repo not found" });
    }

    const updated = await prisma.repo.update({
      where: { id },
      data: { active },
    });

    return {
      id: updated.id,
      active: updated.active,
    };
  });
}
