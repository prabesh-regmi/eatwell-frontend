"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type SpotlightStep = {
  id: string;
  /** One or more CSS selectors; union rect is highlighted. */
  selectors: string[];
  title: string;
  description: string;
  placement?: "right" | "left" | "top" | "bottom" | "auto";
  /** Optional hook before measuring (e.g. expand a menu). */
  beforeShow?: () => void | Promise<void>;
};

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;
const BACKDROP = "rgba(15, 23, 18, 0.72)";

function unionRect(els: HTMLElement[]): Rect | null {
  if (!els.length) return null;
  let top = Infinity;
  let left = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) continue;
    top = Math.min(top, r.top);
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  if (!Number.isFinite(top) || right <= left || bottom <= top) return null;
  return {
    top: top - PAD,
    left: left - PAD,
    width: right - left + PAD * 2,
    height: bottom - top + PAD * 2,
  };
}

function resolvePlacement(
  rect: Rect,
  preferred: SpotlightStep["placement"],
): "right" | "left" | "top" | "bottom" {
  if (preferred && preferred !== "auto") return preferred;
  const spaceRight = window.innerWidth - (rect.left + rect.width);
  const spaceLeft = rect.left;
  if (spaceRight >= 320) return "right";
  if (spaceLeft >= 320) return "left";
  if (rect.top > window.innerHeight / 2) return "top";
  return "bottom";
}

const CONNECTOR_LEN = 40;
const CONNECTOR_GAP = 8; // space between arrow tip and tooltip

function tooltipStyle(rect: Rect, placement: "right" | "left" | "top" | "bottom"): CSSProperties {
  const gap = CONNECTOR_LEN + CONNECTOR_GAP;
  switch (placement) {
    case "right":
      return {
        top: Math.max(16, Math.min(rect.top, window.innerHeight - 200)),
        left: rect.left + rect.width + gap,
      };
    case "left":
      return {
        top: Math.max(16, Math.min(rect.top, window.innerHeight - 200)),
        right: window.innerWidth - rect.left + gap,
      };
    case "top":
      return {
        bottom: window.innerHeight - rect.top + gap,
        left: Math.max(16, Math.min(rect.left, window.innerWidth - 320)),
      };
    case "bottom":
      return {
        top: rect.top + rect.height + gap,
        left: Math.max(16, Math.min(rect.left, window.innerWidth - 320)),
      };
  }
}

/** Dashed stem + arrow tip pointing from the spotlight toward the tooltip. */
function GuideConnector({
  rect,
  placement,
}: {
  rect: Rect;
  placement: "right" | "left" | "top" | "bottom";
}) {
  const stroke = "rgba(255,255,255,0.9)";
  const midY = rect.top + rect.height / 2;
  const midX = rect.left + rect.width / 2;

  const box: CSSProperties =
    placement === "right"
      ? { top: midY - 8, left: rect.left + rect.width, width: CONNECTOR_LEN, height: 16 }
      : placement === "left"
        ? { top: midY - 8, left: rect.left - CONNECTOR_LEN, width: CONNECTOR_LEN, height: 16 }
        : placement === "top"
          ? { top: rect.top - CONNECTOR_LEN, left: midX - 8, width: 16, height: CONNECTOR_LEN }
          : { top: rect.top + rect.height, left: midX - 8, width: 16, height: CONNECTOR_LEN };

  const horizontal = placement === "right" || placement === "left";
  const viewBox = horizontal ? `0 0 ${CONNECTOR_LEN} 16` : `0 0 16 ${CONNECTOR_LEN}`;

  // Line runs from target → arrow tip at the tooltip end.
  const line =
    placement === "right"
      ? { x1: 0, y1: 8, x2: CONNECTOR_LEN - 10, y2: 8 }
      : placement === "left"
        ? { x1: CONNECTOR_LEN, y1: 8, x2: 10, y2: 8 }
        : placement === "bottom"
          ? { x1: 8, y1: 0, x2: 8, y2: CONNECTOR_LEN - 10 }
          : { x1: 8, y1: CONNECTOR_LEN, x2: 8, y2: 10 };

  const arrow =
    placement === "right"
      ? "M 28 3 L 38 8 L 28 13 Z"
      : placement === "left"
        ? "M 12 3 L 2 8 L 12 13 Z"
        : placement === "bottom"
          ? "M 3 28 L 8 38 L 13 28 Z"
          : "M 3 12 L 8 2 L 13 12 Z";

  return (
    <svg
      className="pointer-events-none absolute overflow-visible"
      style={box}
      viewBox={viewBox}
      width={horizontal ? CONNECTOR_LEN : 16}
      height={horizontal ? 16 : CONNECTOR_LEN}
      aria-hidden
    >
      <line
        {...line}
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <path d={arrow} fill={stroke} />
    </svg>
  );
}

function filterPresentSteps(steps: SpotlightStep[]): SpotlightStep[] {
  if (typeof document === "undefined") return steps;
  return steps.filter((step) =>
    step.selectors.some((sel) => document.querySelector(sel) instanceof HTMLElement),
  );
}

function SpotlightTourSession({
  steps,
  onSkip,
  onComplete,
  className,
}: {
  steps: SpotlightStep[];
  onSkip: () => void;
  onComplete: () => void;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [presentTick, setPresentTick] = useState(0);
  const measuring = useRef(false);

  const resolvedSteps = useMemo(
    () => filterPresentSteps(steps),
    // presentTick re-queries the DOM after anchors mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, presentTick],
  );
  const step = resolvedSteps[index] ?? null;
  const isLast = index >= resolvedSteps.length - 1;

  const measure = useCallback(async () => {
    if (!step || measuring.current) return;
    measuring.current = true;
    try {
      if (step.beforeShow) await step.beforeShow();
      const els = step.selectors
        .map((sel) => document.querySelector(sel))
        .filter((n): n is HTMLElement => n instanceof HTMLElement);
      const next = unionRect(els);
      setRect(next);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      if (next) {
        els[0]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
      } else if (!els.length) {
        if (isLast) onComplete();
        else setIndex((i) => i + 1);
      }
    } finally {
      measuring.current = false;
    }
  }, [step, isLast, onComplete]);

  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => setPresentTick((t) => t + 1));
    return () => cancelAnimationFrame(id);
  }, []);

  useLayoutEffect(() => {
    if (!step) return;
    const id = requestAnimationFrame(() => {
      void measure();
    });
    const onResize = () => {
      void measure();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [step, measure]);

  if (!step || !resolvedSteps.length) return null;

  const placement = rect ? resolvePlacement(rect, step.placement ?? "auto") : "right";
  const vw = viewport.w || (typeof window !== "undefined" ? window.innerWidth : 0);

  return createPortal(
    <div
      className={cn("pointer-events-none fixed inset-0 z-[100]", className)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
    >
      {rect ? (
        <>
          <div
            className="pointer-events-auto absolute inset-x-0 top-0"
            style={{ height: Math.max(0, rect.top), background: BACKDROP }}
            aria-hidden
          />
          <div
            className="pointer-events-auto absolute left-0"
            style={{
              top: rect.top,
              width: Math.max(0, rect.left),
              height: rect.height,
              background: BACKDROP,
            }}
            aria-hidden
          />
          <div
            className="pointer-events-auto absolute right-0"
            style={{
              top: rect.top,
              width: Math.max(0, vw - (rect.left + rect.width)),
              height: rect.height,
              background: BACKDROP,
            }}
            aria-hidden
          />
          <div
            className="pointer-events-auto absolute inset-x-0 bottom-0"
            style={{
              top: rect.top + rect.height,
              background: BACKDROP,
            }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute rounded-xl ring-2 ring-white/90"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow: "0 0 0 1px rgba(255,255,255,0.35)",
            }}
            aria-hidden
          />
          <GuideConnector rect={rect} placement={placement} />
        </>
      ) : (
        <div className="pointer-events-auto absolute inset-0" style={{ background: BACKDROP }} />
      )}

      <div
        className="pointer-events-auto absolute z-[101] w-[min(100vw-2rem,20rem)] rounded-2xl border border-white/15 bg-card p-4 shadow-2xl"
        style={
          rect
            ? tooltipStyle(rect, placement)
            : { top: "30%", left: "50%", transform: "translateX(-50%)" }
        }
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Quick guide · {index + 1} of {resolvedSteps.length}
        </p>
        <h2
          id="spotlight-tour-title"
          className="mt-1.5 text-base font-semibold tracking-tight text-foreground"
        >
          {step.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
            Skip
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              if (isLast) onComplete();
              else setIndex((i) => i + 1);
            }}
          >
            {isLast ? "Done" : "Next"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function SpotlightTour({
  open,
  steps,
  onSkip,
  onComplete,
  className,
}: {
  open: boolean;
  steps: SpotlightStep[];
  onSkip: () => void;
  onComplete: () => void;
  className?: string;
}) {
  const [canPortal, setCanPortal] = useState(false);

  // Defer portal until after hydration without syncing from props in an effect.
  useEffect(() => {
    const id = requestAnimationFrame(() => setCanPortal(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!open || !canPortal) return null;

  return (
    <SpotlightTourSession
      key="tour-session"
      steps={steps}
      onSkip={onSkip}
      onComplete={onComplete}
      className={className}
    />
  );
}
