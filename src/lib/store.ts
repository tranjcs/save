"use client";

import { useMemo, useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { getRetailer } from "@/data/retailers";
import { createSeedData } from "@/data/seed";
import { diffActivity } from "@/lib/domain/activity";
import { canTransition } from "@/lib/domain/claims";
import { addDays, formatDate, parseISODate, shiftedNow, toISODate } from "@/lib/domain/dates";
import { windowEndsOn } from "@/lib/domain/evaluate";
import { uid } from "@/lib/domain/ids";
import { formatMoneyShort } from "@/lib/domain/money";
import { listingUrl, runPriceCheck } from "@/lib/domain/simulate";
import type {
  ActivityEvent,
  Category,
  Cents,
  Channel,
  ClaimState,
  ISODate,
  PriceObservation,
  Product,
  ProductIdentifiers,
  Purchase,
  PurchaseItem,
} from "@/lib/domain/types";
import { buildViews, deckItems, summarize, type DataState, type ItemView } from "@/lib/domain/views";

/**
 * Client-only state. Persisted to localStorage on this device and never sent
 * anywhere (no login, no server storage). Retailer policies are static data.
 */

export interface NewPurchaseInput {
  retailerId: string;
  productName: string;
  category: Category;
  identifierKey?: keyof ProductIdentifiers;
  identifier?: string;
  purchasedOn: ISODate;
  unitPrice: Cents;
  quantity: number;
  orderNumber?: string;
  channel: Channel;
  source: "manual" | "receipt";
}

export interface PriceCheckOutcome {
  checked: number;
  events: ActivityEvent[];
  found: Cents;
}

interface Persisted extends DataState {
  clockOffsetDays: number;
  lastCheckAt?: string;
  activitySeenAt?: string;
  seeded: boolean;
}

interface AppState extends Persisted {
  ready: boolean;
  /** Bumped by every action so "now" is re-read after changes. */
  rev: number;
  init(): void;
  reset(mode?: "sample" | "empty"): void;
  priceCheck(): PriceCheckOutcome;
  advanceDay(): ActivityEvent[];
  skip(itemId: string): void;
  undoSkip(itemId: string): void;
  startClaim(itemId: string): void;
  confirmMatch(itemId: string): void;
  advanceClaim(itemId: string, to: ClaimState): void;
  cancelClaim(itemId: string): void;
  addPurchase(input: NewPurchaseInput): string;
  removeItem(itemId: string): void;
  markActivitySeen(): void;
}

const EMPTY: DataState = {
  products: [],
  purchases: [],
  items: [],
  observations: [],
  claims: [],
  skips: {},
  activity: [],
};

const MAX_ACTIVITY = 80;

function dataOf(s: DataState): DataState {
  return {
    products: s.products,
    purchases: s.purchases,
    items: s.items,
    observations: s.observations,
    claims: s.claims,
    skips: s.skips,
    activity: s.activity,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const now = () => shiftedNow(get().clockOffsetDays);
      const views = () => buildViews(dataOf(get()), now());
      const viewFor = (itemId: string) => views().find((v) => v.item.id === itemId);
      const log = (events: ActivityEvent[]) =>
        set((s) => ({ activity: [...events, ...s.activity].slice(0, MAX_ACTIVITY) }));
      const event = (e: Omit<ActivityEvent, "id" | "at">): ActivityEvent => ({
        ...e,
        id: uid("act"),
        at: now().toISOString(),
      });
      const bump = () => set((s) => ({ rev: s.rev + 1 }));

      return {
        ...EMPTY,
        clockOffsetDays: 0,
        seeded: false,
        ready: false,
        rev: 0,

        init() {
          if (!get().seeded) {
            set({ ...createSeedData(new Date()), seeded: true, clockOffsetDays: 0, activitySeenAt: startOfToday() });
          }
          set({ ready: true });
        },

        reset(mode = "sample") {
          set({
            ...(mode === "sample" ? createSeedData(new Date()) : EMPTY),
            seeded: true,
            clockOffsetDays: 0,
            lastCheckAt: undefined,
            activitySeenAt: startOfToday(),
          });
          bump();
        },

        priceCheck() {
          const at = now();
          const before = views();
          const result = runPriceCheck(dataOf(get()), at);
          set((s) => ({ observations: [...s.observations, ...result.observations], lastCheckAt: at.toISOString() }));
          const after = views();
          const events = diffActivity(before, after, at);
          log(events);
          bump();
          const prev = new Map(before.map((v) => [v.item.id, v.evaluation.potentialSavings]));
          const found = after
            .filter((v) => v.evaluation.state === "ELIGIBLE" || v.evaluation.state === "PRICE_DROP")
            .reduce((sum, v) => sum + Math.max(0, v.evaluation.potentialSavings - (prev.get(v.item.id) ?? 0)), 0);
          return { checked: result.checked, events, found };
        },

        advanceDay() {
          const before = views();
          set((s) => ({ clockOffsetDays: s.clockOffsetDays + 1 }));
          const events = diffActivity(before, views(), now());
          log(events);
          bump();
          return events;
        },

        skip(itemId) {
          const v = viewFor(itemId);
          if (!v) return;
          set((s) => ({
            skips: {
              ...s.skips,
              [itemId]: {
                itemId,
                skippedAt: now().toISOString(),
                savingsAtSkip: v.evaluation.potentialSavings,
                daysLeftAtSkip: v.evaluation.daysLeft,
              },
            },
          }));
          bump();
        },

        undoSkip(itemId) {
          set((s) => {
            const skips = { ...s.skips };
            delete skips[itemId];
            return { skips };
          });
          bump();
        },

        startClaim(itemId) {
          const v = viewFor(itemId);
          if (!v || v.claim || v.evaluation.state !== "ELIGIBLE") return;
          const at = now().toISOString();
          set((s) => ({
            claims: [
              ...s.claims,
              {
                id: uid("clm"),
                itemId,
                state: "CLAIM_READY",
                amount: v.evaluation.potentialSavings,
                observationId: v.evaluation.bestQualifying?.id,
                createdAt: at,
                updatedAt: at,
                history: [{ state: "CLAIM_READY", at }],
              },
            ],
          }));
          log([
            event({
              kind: "claim_ready",
              itemId,
              title: `Your ${formatMoneyShort(v.evaluation.potentialSavings)} claim is ready to send`,
              detail: `${v.product.name} · ${v.retailer.shortName}`,
              amount: v.evaluation.potentialSavings,
            }),
          ]);
          bump();
        },

        confirmMatch(itemId) {
          set((s) => ({
            items: s.items.map((i) => (i.id === itemId ? { ...i, matchConfirmedAt: now().toISOString() } : i)),
          }));
          bump();
        },

        advanceClaim(itemId, to) {
          const v = viewFor(itemId);
          const claim = v?.claim;
          if (!v || !claim || !canTransition(claim.state, to)) return;
          const at = now().toISOString();
          // Freeze the amount when the request is sent.
          const amount = claim.state === "CLAIM_READY" ? v.claimAmount : claim.amount;
          set((s) => ({
            claims: s.claims.map((c) =>
              c.id === claim.id
                ? {
                    ...c,
                    state: to,
                    amount,
                    recoveredAmount: to === "RECOVERED" ? amount : c.recoveredAmount,
                    updatedAt: at,
                    history: [...c.history, { state: to, at }],
                  }
                : c,
            ),
          }));
          const money = formatMoneyShort(amount);
          const store = v.retailer.shortName;
          const detail = `${v.product.name} · ${store}`;
          const copy: Partial<Record<ClaimState, Omit<ActivityEvent, "id" | "at">>> = {
            CLAIM_SUBMITTED: { kind: "claim_submitted", title: `You sent your ${money} claim to ${store}`, detail },
            CLAIM_APPROVED: { kind: "claim_approved", title: `Your ${money} claim was approved`, detail },
            CLAIM_DENIED: { kind: "claim_denied", title: `${store} declined your ${money} claim`, detail },
            RECOVERED: { kind: "recovered", title: `${money} recovered`, detail },
            CLAIM_READY: { kind: "claim_ready", title: `Your ${money} claim is ready to send again`, detail },
          };
          const e = copy[to];
          if (e) log([event({ ...e, itemId, amount })]);
          bump();
        },

        cancelClaim(itemId) {
          set((s) => ({ claims: s.claims.filter((c) => c.itemId !== itemId) }));
          bump();
        },

        addPurchase(input) {
          const at = now();
          const retailer = getRetailer(input.retailerId);
          const productId = uid("prd");
          const purchaseId = uid("pur");
          const itemId = uid("itm");
          const name = input.productName.trim();
          const identifiers: ProductIdentifiers =
            input.identifierKey && input.identifier?.trim() ? { [input.identifierKey]: input.identifier.trim() } : {};
          const product: Product = {
            id: productId,
            name,
            shortName: shortNameFor(name),
            category: input.category,
            identifiers,
          };
          const purchase: Purchase = {
            id: purchaseId,
            retailerId: retailer.id,
            orderNumber: input.orderNumber?.trim() || undefined,
            purchasedOn: input.purchasedOn,
            channel: input.channel,
            source: input.source,
            addedAt: at.toISOString(),
          };
          const item: PurchaseItem = {
            id: itemId,
            purchaseId,
            productId,
            quantity: Math.max(1, Math.round(input.quantity)),
            unitPrice: input.unitPrice,
          };
          // The price paid is our first observation; "now" starts equal to it.
          const bought = parseISODate(input.purchasedOn);
          bought.setHours(8, 0, 0, 0);
          const url = listingUrl(retailer, product);
          const obs = (checkId: string, when: Date): PriceObservation => ({
            id: uid("obs"),
            checkId,
            productId,
            retailerId: retailer.id,
            price: input.unitPrice,
            currency: "USD",
            observedAt: new Date(Math.min(when.getTime(), at.getTime())).toISOString(),
            url,
            availability: "in_stock",
            condition: "new",
            priceType: "regular",
          });
          set((s) => ({
            products: [...s.products, product],
            purchases: [...s.purchases, purchase],
            items: [...s.items, item],
            observations: [...s.observations, obs(uid("chk"), bought), obs(uid("chk"), at)],
          }));
          const ends = windowEndsOn(input.purchasedOn, retailer.policy.windowDays);
          const open = toISODate(at) <= ends;
          log([
            event({
              kind: "purchase_added",
              itemId,
              title: open ? `Now watching your ${product.shortName}` : `Added your ${product.shortName}`,
              detail: open
                ? `${retailer.shortName} allows ${retailer.policy.windowDays} days, until ${formatDate(ends)}`
                : `${retailer.shortName}'s ${retailer.policy.windowDays}-day window already closed`,
            }),
          ]);
          bump();
          return itemId;
        },

        removeItem(itemId) {
          set((s) => {
            const item = s.items.find((i) => i.id === itemId);
            if (!item) return {};
            const skips = { ...s.skips };
            delete skips[itemId];
            const otherUsesProduct = s.items.some((i) => i.id !== itemId && i.productId === item.productId);
            return {
              items: s.items.filter((i) => i.id !== itemId),
              purchases: s.items.some((i) => i.id !== itemId && i.purchaseId === item.purchaseId)
                ? s.purchases
                : s.purchases.filter((p) => p.id !== item.purchaseId),
              products: otherUsesProduct ? s.products : s.products.filter((p) => p.id !== item.productId),
              observations: otherUsesProduct ? s.observations : s.observations.filter((o) => o.productId !== item.productId),
              claims: s.claims.filter((c) => c.itemId !== itemId),
              activity: s.activity.filter((a) => a.itemId !== itemId),
              skips,
            };
          });
          bump();
        },

        markActivitySeen() {
          set({ activitySeenAt: new Date(shiftedNow(get().clockOffsetDays).getTime() + 1).toISOString() });
        },
      };
    },
    {
      name: "save-demo",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s): Persisted => ({
        ...dataOf(s),
        clockOffsetDays: s.clockOffsetDays,
        lastCheckAt: s.lastCheckAt,
        activitySeenAt: s.activitySeenAt,
        seeded: s.seeded,
      }),
      // Unknown or older shapes: start over with fresh sample data.
      migrate: () => ({ ...EMPTY, clockOffsetDays: 0, seeded: false }) as unknown as AppState,
    },
  ),
);

/** Sample activity from earlier days starts as already seen. */
function startOfToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/** "headphones" from "Aria Max Wireless Headphones": the last word, lower-cased. */
function shortNameFor(name: string): string {
  const words = name.replace(/[^\p{L}\p{N}\s-]/gu, " ").trim().split(/\s+/);
  const last = words[words.length - 1] ?? name;
  return last.length > 2 ? last.toLowerCase() : name;
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * A tiny client clock. Prerendering must not read the time, so the server
 * snapshot is a fixed 0 (screens wait for `ready` anyway); in the browser the
 * clock ticks every minute and after every store action.
 */
const clock = {
  ms: 0,
  listeners: new Set<() => void>(),
  timer: undefined as ReturnType<typeof setInterval> | undefined,
  tick() {
    clock.ms = Date.now();
    clock.listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    clock.listeners.add(listener);
    if (!clock.timer) clock.timer = setInterval(clock.tick, 60_000);
    return () => {
      clock.listeners.delete(listener);
      if (clock.listeners.size === 0 && clock.timer) {
        clearInterval(clock.timer);
        clock.timer = undefined;
      }
    };
  },
  snapshot() {
    if (clock.ms === 0) clock.ms = Date.now();
    return clock.ms;
  },
};

useAppStore.subscribe((state, prev) => {
  if (state.rev !== prev.rev || state.ready !== prev.ready) clock.tick();
});

/** "Now" for the app, including the demo clock. */
export function useNow(): Date {
  const offset = useAppStore((s) => s.clockOffsetDays);
  const ms = useSyncExternalStore(clock.subscribe, clock.snapshot, () => 0);
  return useMemo(() => shiftedNow(offset, ms), [offset, ms]);
}

export function useData(): DataState {
  return useAppStore(useShallow(dataOf));
}

export function useViews(): ItemView[] {
  const data = useData();
  const now = useNow();
  return useMemo(() => buildViews(data, now), [data, now]);
}

export function useView(itemId: string | undefined): ItemView | undefined {
  const views = useViews();
  return useMemo(() => views.find((v) => v.item.id === itemId), [views, itemId]);
}

export function useDeck(): ItemView[] {
  const views = useViews();
  return useMemo(() => deckItems(views), [views]);
}

export function useSummary() {
  const views = useViews();
  return useMemo(() => summarize(views), [views]);
}

export function useReady(): boolean {
  return useAppStore((s) => s.ready);
}

export function useUnreadCount(): number {
  return useAppStore((s) => {
    const seen = s.activitySeenAt;
    return s.activity.filter((a) => !seen || a.at > seen).length;
  });
}

/** Default purchase date for the add form: today on the demo clock. */
export function todayISO(offsetDays: number): ISODate {
  return toISODate(shiftedNow(offsetDays));
}

export function daysAgoISO(offsetDays: number, days: number): ISODate {
  return toISODate(addDays(shiftedNow(offsetDays), -days));
}
