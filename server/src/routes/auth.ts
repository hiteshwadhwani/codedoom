import { FastifyInstance } from "fastify";
import { Octokit } from "octokit";
import { prisma } from "../lib/prisma.js";
import { config } from "../lib/config.js";
import { authMiddleware } from "../lib/auth.js";

export async function authRoutes(app: FastifyInstance) {
  // POST /api/auth/github — Exchange GitHub OAuth code for JWT
  app.post<{
    Body: { code: string };
  }>("/github", async (request, reply) => {
    const { code } = request.body;

    if (!code) {
      return reply.code(400).send({ error: "Missing authorization code" });
    }

    try {
      // Exchange code for GitHub access token
      const tokenResponse = await fetch(
        "https://github.com/login/oauth/access_token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            client_id: config.github.clientId,
            client_secret: config.github.clientSecret,
            code,
          }),
        }
      );

      const tokenData = (await tokenResponse.json()) as {
        access_token?: string;
        error?: string;
        error_description?: string;
      };

      if (tokenData.error || !tokenData.access_token) {
        app.log.error("GitHub OAuth error:", tokenData);
        return reply.code(400).send({
          error: "GitHub authentication failed",
          details: tokenData.error_description || tokenData.error,
        });
      }

      const accessToken = tokenData.access_token;

      // Fetch GitHub user profile
      const octokit = new Octokit({ auth: accessToken });
      const { data: ghUser } = await octokit.rest.users.getAuthenticated();

      // Upsert user in database
      const user = await prisma.user.upsert({
        where: { githubId: ghUser.id },
        update: {
          username: ghUser.login,
          displayName: ghUser.name,
          email: ghUser.email,
          avatarUrl: ghUser.avatar_url,
          accessToken,
          lastActiveAt: new Date(),
        },
        create: {
          githubId: ghUser.id,
          username: ghUser.login,
          displayName: ghUser.name,
          email: ghUser.email,
          avatarUrl: ghUser.avatar_url,
          accessToken,
        },
      });

      // Create streak record if new user
      await prisma.streak.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      });

      // Generate JWT
      const token = app.jwt.sign(
        { userId: user.id },
        { expiresIn: "30d" }
      );

      return {
        token,
        user: {
          id: user.id,
          githubId: user.githubId,
          username: user.username,
          displayName: user.displayName,
          email: user.email,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt.toISOString(),
          lastActiveAt: user.lastActiveAt.toISOString(),
        },
      };
    } catch (err) {
      app.log.error("Auth error:", err);
      return reply.code(500).send({ error: "Authentication failed" });
    }
  });

  // GET /api/auth/me — Get current user profile
  app.get("/me", {
    preHandler: [authMiddleware],
    handler: async (request, reply) => {
      const user = await prisma.user.findUnique({
        where: { id: request.user!.id },
        select: {
          id: true,
          githubId: true,
          username: true,
          displayName: true,
          email: true,
          avatarUrl: true,
          createdAt: true,
          lastActiveAt: true,
        },
      });

      if (!user) {
        return reply.code(404).send({ error: "User not found" });
      }

      const streak = await prisma.streak.findUnique({
        where: { userId: user.id },
      });

      const badges = await prisma.badge.findMany({
        where: { userId: user.id },
        orderBy: { earnedAt: "desc" },
      });

      return {
        user: {
          ...user,
          createdAt: user.createdAt.toISOString(),
          lastActiveAt: user.lastActiveAt.toISOString(),
        },
        streak: streak
          ? {
              currentStreak: streak.currentStreak,
              longestStreak: streak.longestStreak,
              lastActiveDate: streak.lastActiveDate?.toISOString() ?? null,
              totalApplied: streak.totalApplied,
              totalDismissed: streak.totalDismissed,
              totalViewed: streak.totalViewed,
            }
          : null,
        badges: badges.map((b) => ({
          id: b.id,
          badgeType: b.badgeType,
          earnedAt: b.earnedAt.toISOString(),
        })),
      };
    },
  });
}
