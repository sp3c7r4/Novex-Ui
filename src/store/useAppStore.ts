import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";

/* @info - Session only. Workspace role is per membership and comes from the
   service layer, never from this store. */
interface AppState {
  user: User | null;
  setUser: (user: User | null) => void;
  signOut: () => void;
  /** id of this browser's device session, so the Devices list can mark it */
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
  /* @info - Last-opened workspace slug per user id, so a shared browser does not
     send one person to another person's workspace. Survives sign-out on purpose. */
  lastWorkspace: Record<string, string>;
  setLastWorkspace: (userId: string, slug: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      signOut: () => set({ user: null, sessionId: null }),
      sessionId: null,
      setSessionId: (sessionId) => set({ sessionId }),
      lastWorkspace: {},
      setLastWorkspace: (userId, slug) =>
        set((state) =>
          state.lastWorkspace[userId] === slug
            ? state
            : { lastWorkspace: { ...state.lastWorkspace, [userId]: slug } },
        ),
    }),
    {
      name: "boycode-session",
      partialize: (state) => ({
        user: state.user,
        sessionId: state.sessionId,
        lastWorkspace: state.lastWorkspace,
      }),
    },
  ),
);
