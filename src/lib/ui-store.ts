"use client";

import { create } from "zustand";

/** Transient UI state (not persisted). Lives above routes so it survives navigation. */
interface UiState {
  claimItemId?: string;
  openClaim(itemId: string): void;
  closeClaim(): void;
}

export const useUi = create<UiState>()((set) => ({
  claimItemId: undefined,
  openClaim: (itemId) => set({ claimItemId: itemId }),
  closeClaim: () => set({ claimItemId: undefined }),
}));
