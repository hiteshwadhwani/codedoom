import { z } from "zod";

// ============================================
// Enums
// ============================================

export const SuggestionType = z.enum([
  "bug_fix",
  "security",
  "performance",
  "refactor",
  "style",
  "modernize",
  "chaos",
]);
export type SuggestionType = z.infer<typeof SuggestionType>;

export const SuggestionStatus = z.enum([
  "pending",
  "applied",
  "dismissed",
  "chatting",
  "stale",
]);
export type SuggestionStatus = z.infer<typeof SuggestionStatus>;

export const InteractionType = z.enum([
  "view",
  "apply",
  "dismiss",
  "chat",
  "share",
  "long_view",
]);
export type InteractionType = z.infer<typeof InteractionType>;

export const BadgeType = z.enum([
  "first_blood",
  "bug_slayer_1",
  "bug_slayer_2",
  "bug_slayer_3",
  "bug_slayer_4",
  "bug_slayer_5",
  "week_warrior",
  "monthly_menace",
  "speed_demon",
  "doom_veteran",
  "influencer",
  "chaos_survivor",
]);
export type BadgeType = z.infer<typeof BadgeType>;

// ============================================
// API Response Types
// ============================================

export const UserSchema = z.object({
  id: z.string(),
  githubId: z.number(),
  username: z.string(),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  createdAt: z.string(),
  lastActiveAt: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const RepoSchema = z.object({
  id: z.string(),
  githubRepoId: z.number(),
  fullName: z.string(),
  defaultBranch: z.string(),
  primaryLanguage: z.string().nullable(),
  description: z.string().nullable(),
  starCount: z.number(),
  active: z.boolean(),
  lastScannedAt: z.string().nullable(),
});
export type Repo = z.infer<typeof RepoSchema>;

export const SuggestionSchema = z.object({
  id: z.string(),
  repoId: z.string(),
  repoFullName: z.string(),
  type: SuggestionType,
  status: SuggestionStatus,
  title: z.string(),
  description: z.string(),
  filePath: z.string(),
  originalCode: z.string(),
  suggestedCode: z.string(),
  confidence: z.number().min(0).max(1),
  impact: z.number().min(1).max(5),
  difficulty: z.number().min(1).max(5),
  feedScore: z.number(),
  prUrl: z.string().nullable(),
  prNumber: z.number().nullable(),
  createdAt: z.string(),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;

export const StreakSchema = z.object({
  currentStreak: z.number(),
  longestStreak: z.number(),
  lastActiveDate: z.string().nullable(),
  totalApplied: z.number(),
  totalDismissed: z.number(),
  totalViewed: z.number(),
});
export type Streak = z.infer<typeof StreakSchema>;

export const BadgeSchema = z.object({
  id: z.string(),
  badgeType: BadgeType,
  earnedAt: z.string(),
});
export type Badge = z.infer<typeof BadgeSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  createdAt: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// ============================================
// API Request Types
// ============================================

export const AuthCallbackSchema = z.object({
  code: z.string(),
});

export const ToggleRepoSchema = z.object({
  repoId: z.string(),
  active: z.boolean(),
});

export const FeedQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().min(1).max(50).default(20),
  type: SuggestionType.optional(),
});

export const ApplySuggestionSchema = z.object({
  suggestionId: z.string(),
});

export const DismissSuggestionSchema = z.object({
  suggestionId: z.string(),
});

export const ChatRequestSchema = z.object({
  suggestionId: z.string(),
  message: z.string(),
});

// ============================================
// API Response Wrappers
// ============================================

export const FeedResponseSchema = z.object({
  suggestions: z.array(SuggestionSchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
});
export type FeedResponse = z.infer<typeof FeedResponseSchema>;

export const AuthResponseSchema = z.object({
  token: z.string(),
  user: UserSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const ApplyResponseSchema = z.object({
  prUrl: z.string(),
  prNumber: z.number(),
});
export type ApplyResponse = z.infer<typeof ApplyResponseSchema>;

export const GenerateResponseSchema = z.object({
  count: z.number(),
  message: z.string(),
});
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;

// ============================================
// Constants
// ============================================

export const SUGGESTION_TYPE_LABELS: Record<SuggestionType, string> = {
  bug_fix: "Bug Fix",
  security: "Security",
  performance: "Performance",
  refactor: "Refactor",
  style: "Style",
  modernize: "Modernize",
  chaos: "Chaos",
};

export const SUGGESTION_TYPE_COLORS: Record<SuggestionType, string> = {
  bug_fix: "#ef4444",
  security: "#f59e0b",
  performance: "#10b981",
  refactor: "#6366f1",
  style: "#8b5cf6",
  modernize: "#06b6d4",
  chaos: "#e94560",
};

export const GENERATION_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_SUGGESTIONS_PER_CYCLE = 15; // 3-5 files × 1-3 suggestions
export const FILES_PER_SCAN = 5;
