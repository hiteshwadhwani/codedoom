import { Octokit } from "octokit";
import OpenAI from "openai";
import { prisma } from "../lib/prisma.js";
import { config } from "../lib/config.js";
import type { Repo } from "@prisma/client";

const openai = new OpenAI({ apiKey: config.openai.apiKey });

const FILES_PER_SCAN = 5;
const MAX_FILE_SIZE = 50000; // 50KB max per file

// File extensions we care about
const SCANNABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".rb",
  ".swift",
  ".kt",
  ".c",
  ".cpp",
  ".cs",
  ".php",
  ".vue",
  ".svelte",
]);

// Directories to skip
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "vendor",
  "__pycache__",
  ".expo",
  "coverage",
  ".turbo",
  "target",
]);

interface FileInfo {
  path: string;
  sha: string;
}

interface AISuggestion {
  type: "bug_fix" | "security" | "performance" | "refactor" | "style" | "modernize";
  title: string;
  description: string;
  originalCode: string;
  suggestedCode: string;
  confidence: number;
  impact: number;
  difficulty: number;
}

/**
 * Main entry point: scan active repos and generate AI suggestions
 */
export async function scanAndGenerate(
  userId: string,
  accessToken: string,
  activeRepos: Repo[]
): Promise<number> {
  const octokit = new Octokit({ auth: accessToken });
  let totalGenerated = 0;

  for (const repo of activeRepos) {
    try {
      const files = await getScannableFiles(octokit, repo);
      if (files.length === 0) continue;

      // Pick random files to scan
      const selectedFiles = pickRandom(files, FILES_PER_SCAN);

      for (const file of selectedFiles) {
        try {
          const content = await getFileContent(octokit, repo, file.path);
          if (!content || content.length > MAX_FILE_SIZE) continue;

          // Check if we already have pending suggestions for this file
          const existing = await prisma.suggestion.count({
            where: {
              userId,
              repoId: repo.id,
              filePath: file.path,
              status: "PENDING",
            },
          });
          if (existing > 0) continue;

          // Generate suggestions via OpenAI
          const suggestions = await generateSuggestions(content, file.path, repo);

          // Store suggestions
          for (const suggestion of suggestions) {
            const feedScore = calculateFeedScore(suggestion);
            await prisma.suggestion.create({
              data: {
                userId,
                repoId: repo.id,
                type: mapSuggestionType(suggestion.type),
                title: suggestion.title,
                description: suggestion.description,
                filePath: file.path,
                originalCode: suggestion.originalCode,
                suggestedCode: suggestion.suggestedCode,
                confidence: suggestion.confidence,
                impact: suggestion.impact,
                difficulty: suggestion.difficulty,
                feedScore,
              },
            });
            totalGenerated++;
          }
        } catch (err) {
          console.error(`Error processing file ${file.path}:`, err);
          continue;
        }
      }

      // Update last scanned timestamp
      await prisma.repo.update({
        where: { id: repo.id },
        data: { lastScannedAt: new Date() },
      });
    } catch (err) {
      console.error(`Error scanning repo ${repo.fullName}:`, err);
      continue;
    }
  }

  return totalGenerated;
}

/**
 * Get list of scannable files from a repo's file tree
 */
async function getScannableFiles(
  octokit: Octokit,
  repo: Repo
): Promise<FileInfo[]> {
  const [owner, repoName] = repo.fullName.split("/");

  try {
    const { data: tree } = await octokit.rest.git.getTree({
      owner,
      repo: repoName,
      tree_sha: repo.defaultBranch,
      recursive: "true",
    });

    return tree.tree
      .filter((item) => {
        if (item.type !== "blob" || !item.path || !item.sha) return false;

        // Check extension
        const ext = "." + item.path.split(".").pop();
        if (!SCANNABLE_EXTENSIONS.has(ext)) return false;

        // Skip ignored directories
        const parts = item.path.split("/");
        if (parts.some((p) => SKIP_DIRS.has(p))) return false;

        // Skip test/spec files for now (too noisy)
        if (item.path.includes(".test.") || item.path.includes(".spec."))
          return false;

        return true;
      })
      .map((item) => ({
        path: item.path!,
        sha: item.sha!,
      }));
  } catch {
    return [];
  }
}

/**
 * Fetch file content from GitHub
 */
async function getFileContent(
  octokit: Octokit,
  repo: Repo,
  filePath: string
): Promise<string | null> {
  const [owner, repoName] = repo.fullName.split("/");

  try {
    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo: repoName,
      path: filePath,
      ref: repo.defaultBranch,
    });

    if ("content" in data && data.type === "file") {
      return Buffer.from(data.content, "base64").toString("utf-8");
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Use OpenAI to analyze a file and generate code improvement suggestions
 */
async function generateSuggestions(
  fileContent: string,
  filePath: string,
  repo: Repo
): Promise<AISuggestion[]> {
  const systemPrompt = `You are a senior code reviewer analyzing files from a GitHub repository. Your job is to find real, actionable code improvements.

For each suggestion, provide:
1. The EXACT original code snippet (copy-paste from the file, must be findable via string match)
2. The improved code snippet (drop-in replacement)
3. A confidence score (0-1) for how sure you are the change is correct
4. An impact score (1-5) for how meaningful the improvement is
5. A difficulty score (1-5) for how complex the change is

IMPORTANT:
- The original code must be an EXACT substring of the file content
- Keep snippets focused — don't include the entire file
- Each suggestion should be independent (can be applied separately)
- Be practical, not pedantic. Skip trivial formatting-only changes.
- If the code is already well-written, return fewer or zero suggestions.

Respond with valid JSON only — an array of suggestion objects:
[
  {
    "type": "bug_fix|security|performance|refactor|style|modernize",
    "title": "Short descriptive title (max 80 chars)",
    "description": "1-2 sentence explanation of why this change matters",
    "originalCode": "exact code from the file",
    "suggestedCode": "improved replacement code",
    "confidence": 0.85,
    "impact": 3,
    "difficulty": 2
  }
]

If no meaningful improvements found, return an empty array: []`;

  const userPrompt = `Repository: ${repo.fullName}
File: ${filePath}
Language: ${repo.primaryLanguage || "unknown"}

Analyze the following code and generate 1-3 concrete improvement suggestions. Focus on:
- Bug fixes (null checks, off-by-one errors, race conditions, memory leaks)
- Security issues (injection, exposure, auth problems)
- Performance improvements (unnecessary allocations, N+1 queries, inefficient algorithms)
- Refactoring (extract functions, reduce complexity, better naming)
- Style cleanup (unused imports, dead code, inconsistent patterns)
- Modernization (deprecated APIs, newer language features, better patterns)

CODE TO ANALYZE:
\`\`\`
${fileContent}
\`\`\``;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 4096,
      temperature: 0.3,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const text = response.choices[0]?.message?.content || "";

    // Extract JSON from response (handle both raw array and wrapped object)
    let suggestions: AISuggestion[];
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      suggestions = parsed;
    } else if (parsed.suggestions && Array.isArray(parsed.suggestions)) {
      suggestions = parsed.suggestions;
    } else {
      // Try to find an array in any top-level key
      const arrayValue = Object.values(parsed).find(Array.isArray);
      suggestions = (arrayValue as AISuggestion[]) || [];
    }

    // Validate each suggestion
    return suggestions.filter((s) => {
      if (!s.type || !s.title || !s.originalCode || !s.suggestedCode)
        return false;
      if (s.originalCode === s.suggestedCode) return false;
      if (!fileContent.includes(s.originalCode)) return false; // Must be exact match
      if (s.confidence < 0 || s.confidence > 1) return false;
      if (s.impact < 1 || s.impact > 5) return false;
      if (s.difficulty < 1 || s.difficulty > 5) return false;
      return true;
    });
  } catch (err) {
    console.error("OpenAI API error:", err);
    return [];
  }
}

/**
 * Calculate feed score: quick wins with high impact rank first
 * Security issues get a boost
 */
function calculateFeedScore(suggestion: AISuggestion): number {
  let score = suggestion.confidence * suggestion.impact * (1 / suggestion.difficulty);

  // Security boost
  if (suggestion.type === "security") {
    score *= 1.5;
  }

  // Bug fix boost
  if (suggestion.type === "bug_fix") {
    score *= 1.2;
  }

  return Math.round(score * 100) / 100;
}

/**
 * Map string type to Prisma enum
 */
function mapSuggestionType(type: string) {
  const map: Record<string, any> = {
    bug_fix: "BUG_FIX",
    security: "SECURITY",
    performance: "PERFORMANCE",
    refactor: "REFACTOR",
    style: "STYLE",
    modernize: "MODERNIZE",
  };
  return map[type] || "REFACTOR";
}

/**
 * Pick N random items from an array
 */
function pickRandom<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}
