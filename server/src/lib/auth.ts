import { FastifyRequest, FastifyReply } from "fastify";
import { prisma } from "./prisma.js";

export interface AuthUser {
  id: string;
  githubId: number;
  username: string;
  accessToken: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return reply.code(401).send({ error: "Missing authorization token" });
    }

    const token = authHeader.slice(7);
    const decoded = request.server.jwt.verify<{ userId: string }>(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        githubId: true,
        username: true,
        accessToken: true,
      },
    });

    if (!user) {
      return reply.code(401).send({ error: "User not found" });
    }

    request.user = user;
  } catch (err) {
    return reply.code(401).send({ error: "Invalid or expired token" });
  }
}
