"use client";

import { create } from "zustand";
import { api, type OrgSummary, type User } from "./api";

type Status = "idle" | "loading" | "signedIn" | "signedOut";

type AuthState = {
  status: Status;
  user: User | null;
  organizations: OrgSummary[];
  load: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; displayName: string }) => Promise<void>;
  logout: (everywhere?: boolean) => Promise<void>;
};

const signedOut = { status: "signedOut" as const, user: null, organizations: [] };

export const useAuthStore = create<AuthState>()((set, get) => ({
  status: "idle",
  user: null,
  organizations: [],

  load: async () => {
    if (get().status === "loading") return;
    set({ status: "loading" });
    try {
      const me = await api.me();
      set({ status: "signedIn", user: me.user, organizations: me.organizations });
    } catch {
      set(signedOut);
    }
  },

  login: async (email, password) => {
    await api.login(email, password);
    const me = await api.me();
    set({ status: "signedIn", user: me.user, organizations: me.organizations });
  },

  register: async (input) => {
    await api.register(input);
    await get().login(input.email, input.password);
  },

  logout: async (everywhere = false) => {
    try {
      await (everywhere ? api.logoutAll() : api.logout());
    } finally {
      set(signedOut);
    }
  },
}));
