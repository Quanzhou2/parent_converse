"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OnboardingAnswers } from "./types";

export type DraftAnswers = Partial<OnboardingAnswers>;

interface OnboardingStore {
  draft: DraftAnswers;
  personaId: string | null;
  sessionId: string | null;
  setField: <K extends keyof OnboardingAnswers>(
    key: K,
    value: OnboardingAnswers[K],
  ) => void;
  setMany: (patch: DraftAnswers) => void;
  setPersonaId: (id: string | null) => void;
  setSessionId: (id: string | null) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      draft: {},
      personaId: null,
      sessionId: null,
      setField: (key, value) =>
        set((state) => ({ draft: { ...state.draft, [key]: value } })),
      setMany: (patch) =>
        set((state) => ({ draft: { ...state.draft, ...patch } })),
      setPersonaId: (id) => set({ personaId: id }),
      setSessionId: (id) => set({ sessionId: id }),
      reset: () => set({ draft: {}, personaId: null, sessionId: null }),
    }),
    { name: "jiange_onboarding_draft" },
  ),
);
