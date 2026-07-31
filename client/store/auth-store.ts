import { create } from "zustand";
import { api } from "@/lib/api";

export type User = {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  createdAt: string;
  updatedAt: string;
};

type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

type AuthStore = {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  initialized: boolean;

  login: (data: { email: string; password: string }) => Promise<boolean>;
  signup: (data: {
    name: string;
    email: string;
    password: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  clearError: () => void;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "response" in error) {
    const response = error.response as {
      data?: { message?: string };
    };

    return response.data?.message ?? "Something went wrong. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  status: "idle",
  error: null,
  initialized: false,

  async login(data) {
    set({ status: "loading", error: null });

    try {
      const response = await api.post<ApiResponse<User>>("/auth/login", data);

      set({
        user: response.data.data,
        status: "authenticated",
      });

      return true;
    } catch (error) {
      set({
        user: null,
        status: "unauthenticated",
        error: getErrorMessage(error),
      });

      return false;
    }
  },

  async signup(data) {
    set({ status: "loading", error: null });

    try {
      const response = await api.post<ApiResponse<User>>("/auth/signup", data);

      set({
        user: response.data.data,
        status: "authenticated",
      });

      return true;
    } catch (error) {
      set({
        user: null,
        status: "unauthenticated",
        error: getErrorMessage(error),
      });

      return false;
    }
  },

  async logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      set({
        user: null,
        status: "unauthenticated",
        error: null,
      });
    }
  },

  async hydrate() {
    try {
      const response = await api.get<ApiResponse<User>>("/auth/me");

      set({
        user: response.data.data,
        status: "authenticated",
        initialized: true,
      });
    } catch {
      set({
        user: null,
        status: "unauthenticated",
        initialized: true,
      });
    }
  },

  clearError() {
    set({ error: null });
  },
}));