"use client";

import { HeartIcon, XIcon } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { ItemView } from "@/lib/domain/views";
import { cn } from "@/lib/utils";
import { claimActions } from "./claim-actions";
import { OpportunityCard } from "./opportunity-card";

const SWIPE_DISTANCE = 110;
const SWIPE_VELOCITY = 600;

/**
 * Tinder-style deck. Swipe (or press) right to claim, left to skip.
 * Arrow keys work when the deck has focus.
 */
export function SwipeDeck({ items, className }: { items: ItemView[]; className?: string }) {
  const [direction, setDirection] = useState<1 | -1>(1);
  const visible = items.slice(0, 3);
  const top = visible[0];

  const act = useCallback((view: ItemView, dir: 1 | -1) => {
    setDirection(dir);
    if (dir === -1) claimActions.skip(view);
    else claimActions.claim(view);
  }, []);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div
        role="region"
        aria-label="Price drops. Use left and right arrow keys to skip or claim."
        tabIndex={0}
        onKeyDown={(e) => {
          if (!top) return;
          if (e.key === "ArrowLeft") act(top, -1);
          if (e.key === "ArrowRight") act(top, 1);
        }}
        className="relative min-h-0 flex-1 rounded-[1.75rem] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <AnimatePresence initial={false} custom={direction}>
          {visible
            .map((view, index) => ({ view, index }))
            .reverse()
            .map(({ view, index }) =>
              index === 0 ? (
                <TopCard
                  key={view.item.id}
                  view={view}
                  total={items.length}
                  onSwipe={(dir) => act(view, dir)}
                />
              ) : (
                <motion.div
                  key={view.item.id}
                  className="pointer-events-none absolute inset-0"
                  initial={{ scale: 0.9, y: 28, opacity: 0 }}
                  animate={{ scale: 1 - index * 0.045, y: index * 14, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  aria-hidden
                >
                  <OpportunityCard view={view} position={index + 1} total={items.length} />
                </motion.div>
              ),
            )}
        </AnimatePresence>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[13px] text-muted-foreground short:mt-3 short:text-xs">
        Swipe right to claim <HeartIcon className="size-3.5 fill-primary text-primary" /> · Swipe left to skip
      </p>

      <div className="mt-3 flex items-center justify-center gap-10 short:mt-2">
        <button
          type="button"
          disabled={!top}
          onClick={() => top && act(top, -1)}
          aria-label="Skip"
          className="grid size-16 place-items-center rounded-full border short:size-14 border-border bg-card text-danger shadow-card transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/40 active:scale-95 disabled:opacity-40"
        >
          <XIcon className="size-7" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          disabled={!top}
          onClick={() => top && act(top, 1)}
          aria-label="Claim"
          className="grid size-16 place-items-center rounded-full bg-primary short:size-14 text-primary-foreground shadow-float transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/40 active:scale-95 disabled:opacity-40"
        >
          <HeartIcon className="size-7 fill-current" />
        </button>
      </div>
    </div>
  );
}

function TopCard({ view, total, onSwipe }: { view: ItemView; total: number; onSwipe: (dir: 1 | -1) => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14]);
  const claimOpacity = useTransform(x, [24, 110], [0, 1]);
  const skipOpacity = useTransform(x, [-110, -24], [1, 0]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x;
    const vx = info.velocity.x;
    if (dx > SWIPE_DISTANCE || vx > SWIPE_VELOCITY) {
      onSwipe(1);
      // A name-only match stays in the deck until confirmed: spring back.
      if (view.evaluation.state === "PRICE_DROP") animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
    } else if (dx < -SWIPE_DISTANCE || vx < -SWIPE_VELOCITY) {
      onSwipe(-1);
    } else {
      animate(x, 0, { type: "spring", stiffness: 500, damping: 32 });
    }
  };

  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ x, rotate }}
      drag="x"
      dragElastic={0.9}
      dragMomentum={false}
      onDragEnd={onDragEnd}
      onTap={() => {
        if (Math.abs(x.get()) < 4) router.push(`/purchases/${view.item.id}`);
      }}
      initial={{ scale: 0.955, y: 14 }}
      animate={{ scale: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : "exit"}
      variants={{
        exit: (dir: number) => ({
          x: dir * 560,
          rotate: dir * 22,
          opacity: 0,
          transition: { duration: 0.32, ease: [0.32, 0, 0.67, 0] },
        }),
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <OpportunityCard view={view} position={1} total={total} />
      <motion.span
        style={{ opacity: claimOpacity }}
        className="pointer-events-none absolute top-8 left-6 -rotate-12 rounded-lg border-[3px] border-primary px-3 py-1 text-xl font-extrabold tracking-wider text-primary"
      >
        CLAIM
      </motion.span>
      <motion.span
        style={{ opacity: skipOpacity }}
        className="pointer-events-none absolute top-8 right-6 rotate-12 rounded-lg border-[3px] border-danger px-3 py-1 text-xl font-extrabold tracking-wider text-danger"
      >
        SKIP
      </motion.span>
    </motion.div>
  );
}
