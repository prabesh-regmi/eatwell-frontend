import { create } from "zustand";

export type AuthStatus = "bootstrapping" | "authenticated" | "anonymous";

type AuthState = {
  accessToken: string | null;
  status: AuthStatus;
  setAccessToken: (token: string | null) => void;
  setSession: (token: string) => void;
  setStatus: (status: AuthStatus) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  status: "bootstrapping",
  setAccessToken: (token) =>
    set({
      accessToken: token,
      status: token ? "authenticated" : "anonymous",
    }),
  setSession: (token) => set({ accessToken: token, status: "authenticated" }),
  setStatus: (status) => set({ status }),
  clear: () => set({ accessToken: null, status: "anonymous" }),
}));
