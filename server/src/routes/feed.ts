import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { authMiddleware } from "../lib/auth.js";

export async function feedRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authMiddleware);

  // GET /api/feed — Get paginated feed of suggestions
  app.get<{
    Querystring: {
      cursor?: string;
      limit?: string;
      type?: string;
    };
  }>("/", async (request) => {
    const userId = request.user!.id;
    const limit = Math.min(parseInt(request.query.limit || "20", 10), 50);
    const cursor = request.query.cursor;
    const typeFilter = request.query.type;

    // Build where clause
    const where: any = {
      userId,
      status: "PENDING", // Only show pending suggestions
    };

    if (typeFilter) {
      where.type = typeFilter.toUpperCase();
    }

    // Cursor-based pagination using feedScore + id
    if (cursor) {
      const [scoreStr, id] = cursor.split("_");
      const score = parseFloat(scoreStr);
      where.OR = [
        { feedScore: { lt: score } },
        { feedScore: score, id: { lt: id } },
      ];
    }

    const suggestions = await prisma.suggestion.findMany({
      where,
      orderBy: [{ feedScore: "desc" }, { id: "desc" }],
      take: limit + 1, // Fetch one extra to determine hasMore
      include: {
        repo: {
          select: { fullName: true },
        },
      },
    });

    const hasMore = suggestions.length > limit;
    const results = hasMore ? suggestions.slice(0, limit) : suggestions;

    const nextCursor =
      hasMore && results.length > 0
        ? `${results[results.length - 1].feedScore}_${results[results.length - 1].id}`
        : null;

    // Record view interactions (fire-and-forget)
    if (results.length > 0) {
      prisma.interaction
        .createMany({
          data: results.map((s) => ({
            userId,
            suggestionId: s.id,
            type: "VIEW" as const,
          })),
          skipDuplicates: true,
        })
        .catch(() => {}); // non-blocking
    }

    return {
      suggestions: results.map((s) => ({
        id: s.id,
        repoId: s.repoId,
        repoFullName: s.repo.fullName,
        type: s.type.toLowerCase(),
        status: s.status.toLowerCase(),
        title: s.title,
        description: s.description,
        filePath: s.filePath,
        originalCode: s.originalCode,
        suggestedCode: s.suggestedCode,
        confidence: s.confidence,
        impact: s.impact,
        difficulty: s.difficulty,
        feedScore: s.feedScore,
        prUrl: s.prUrl,
        prNumber: s.prNumber,
        createdAt: s.createdAt.toISOString(),
      })),
      nextCursor,
      hasMore,
    };
  });
}
