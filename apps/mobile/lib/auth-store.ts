import { create } from "zustand";
import { api } from "./api";

interface User {
  id: string;
  githubId: number;
  username: string;
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
}

interface Streak {
  currentStreak: number;
  longestStreak: number;
  totalApplied: number;
  totalDismissed: number;
  totalViewed: number;
}

interface AuthState {
  user: User | null;
  streak: Streak | null;
  badges: any[];
  isLoading: boolean;
  isAuthenticated: boolean;

  initialize: () => Promise<void>;
  login: (code: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  streak: null,
  badges: [],
  isLoading: true,
  isAuthenticated: false,

  initialize: async () => {
    try {
      await api.init();
      if (api.getToken()) {
        const { user, streak, badges } = await api.getMe();
        set({
          user,
          streak,
          badges,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch {
      api.setToken(null);
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  login: async (code: string) => {
    const { token, user } = await api.authWithGitHub(code);
    api.setToken(token);
    set({ user, isAuthenticated: true });
    // Fetch full profile
    await get().refreshProfile();
  },

  logout: () => {
    api.setToken(null);
    set({
      user: null,
      streak: null,
      badges: [],
      isAuthenticated: false,
    });
  },

  refreshProfile: async () => {
    try {
      const { user, streak, badges } = await api.getMe();
      set({ user, streak, badges });
    } catch {
      // Silently fail
    }
  },
}));
