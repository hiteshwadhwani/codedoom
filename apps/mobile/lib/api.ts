import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3001";

class ApiClient {
  private token: string | null = null;

  async init() {
    this.token = await SecureStore.getItemAsync("auth_token");
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      SecureStore.setItemAsync("auth_token", token);
    } else {
      SecureStore.deleteItemAsync("auth_token");
    }
  }

  getToken() {
    return this.token;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, body.error || "Request failed", body);
    }

    return res.json();
  }

  // Auth
  async authWithGitHub(code: string) {
    return this.request<{
      token: string;
      user: any;
    }>("/api/auth/github", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  }

  async getMe() {
    return this.request<{
      user: any;
      streak: any;
      badges: any[];
    }>("/api/auth/me");
  }

  // Repos
  async getRepos() {
    return this.request<{ repos: any[] }>("/api/repos");
  }

  async syncRepos() {
    return this.request<{ synced: number; repos: any[] }>("/api/repos/sync", {
      method: "POST",
    });
  }

  async toggleRepo(repoId: string, active: boolean) {
    return this.request<{ id: string; active: boolean }>(
      `/api/repos/${repoId}/toggle`,
      {
        method: "PATCH",
        body: JSON.stringify({ active }),
      }
    );
  }

  // Feed
  async getFeed(params?: { cursor?: string; limit?: number; type?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.cursor) searchParams.set("cursor", params.cursor);
    if (params?.limit) searchParams.set("limit", params.limit.toString());
    if (params?.type) searchParams.set("type", params.type);

    const qs = searchParams.toString();
    return this.request<{
      suggestions: any[];
      nextCursor: string | null;
      hasMore: boolean;
    }>(`/api/feed${qs ? `?${qs}` : ""}`);
  }

  // Suggestions
  async getSuggestion(id: string) {
    return this.request<{
      suggestion: any;
      chatMessages: any[];
    }>(`/api/suggestions/${id}`);
  }

  async applySuggestion(id: string) {
    return this.request<{
      prUrl: string;
      prNumber: number;
    }>(`/api/suggestions/${id}/apply`, { method: "POST" });
  }

  async dismissSuggestion(id: string) {
    return this.request<{ success: boolean }>(
      `/api/suggestions/${id}/dismiss`,
      { method: "POST" }
    );
  }

  // Generate
  async generateSuggestions() {
    return this.request<{
      count: number;
      message: string;
    }>("/api/generate", { method: "POST" });
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: any
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const api = new ApiClient();
