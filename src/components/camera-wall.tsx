"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveVideo } from "@/components/live-video";
import { useI18n } from "@/components/locale-provider";
import type { CameraFeedItem } from "@/lib/camera-types";

type CameraWallProps = {
  cameras: CameraFeedItem[];
  liveLabel?: string;
};

const GROUP_SIZES = [2, 3, 4, 5, 6, 7, 8] as const;
type GroupSize = (typeof GROUP_SIZES)[number];
type ViewMode = { type: "group"; size: GroupSize } | { type: "focus" };

function useWideLayout() {
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return wide;
}

function layoutTemplate(size: number, wide: boolean) {
  switch (size) {
    case 1:
      return { cols: 1, rows: 1 };
    case 2:
      return wide ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
    case 3:
      return wide ? { cols: 3, rows: 1 } : { cols: 1, rows: 3 };
    case 5:
      return wide ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 };
    case 6:
      return wide ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 };
    case 7:
      return wide ? { cols: 4, rows: 2 } : { cols: 2, rows: 4 };
    case 8:
      return wide ? { cols: 4, rows: 2 } : { cols: 2, rows: 4 };
    default:
      return { cols: 2, rows: 2 };
  }
}

function CameraFeed({
  camera,
  liveLabel,
}: {
  camera: CameraFeedItem;
  liveLabel?: string;
}) {
  const { t } = useI18n();
  const isDoorman = camera.kind === "videoportero";
  const live = Boolean(camera.stream_url);
  const statusLabel = live ? t.common.live : (liveLabel ?? t.common.rec);

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden rounded-sm border border-border bg-[#07150f]">
      {live ? (
        <LiveVideo
          src={camera.stream_url ?? ""}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={`cctv-feed absolute inset-0 ${isDoorman ? "cctv-feed-doorman" : ""}`}
          aria-hidden="true"
        >
          <span className="cctv-scan" />
          <span className="cctv-noise" />
          {isDoorman ? <span className="cctv-visitor" /> : null}
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
        <span className="rounded-sm bg-background/80 px-2 py-1 text-[0.65rem] tracking-[0.14em] text-accent uppercase">
          {camera.name}
        </span>
        <span
          className={`flex items-center gap-1.5 text-[0.65rem] ${
            live || liveLabel ? "text-accent" : "text-red-400"
          }`}
        >
          <span
            className={`size-1.5 animate-pulse rounded-full ${
              live || liveLabel ? "bg-accent" : "bg-red-400"
            }`}
          />
          {statusLabel}
        </span>
      </div>
    </div>
  );
}

export function CameraWall({ cameras, liveLabel }: CameraWallProps) {
  const { t } = useI18n();
  const feeds = cameras;
  const wide = useWideLayout();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<ViewMode>({ type: "group", size: 2 });
  const [page, setPage] = useState(0);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const swipe = useRef({ x: 0, active: false, moved: false });
  const userChose = useRef(false);

  const pageSize = mode.type === "focus" ? 1 : mode.size;
  const pageCount = Math.max(1, Math.ceil(feeds.length / pageSize));
  const currentIndex = mode.type === "focus" ? focusedIndex : page * mode.size;
  const safePage = ((page % pageCount) + pageCount) % pageCount;
  const safeFocus =
    feeds.length === 0
      ? 0
      : ((focusedIndex % feeds.length) + feeds.length) % feeds.length;

  const visible = useMemo(() => {
    if (feeds.length === 0) return [];
    if (mode.type === "focus") return [feeds[safeFocus]];
    const start = safePage * mode.size;
    return feeds.slice(start, start + mode.size);
  }, [feeds, mode, safeFocus, safePage]);

  const emptySlots =
    mode.type === "group" ? Math.max(0, mode.size - visible.length) : 0;
  const canCycle = feeds.length > pageSize;

  const goNext = useCallback(() => {
    if (feeds.length === 0) return;
    if (mode.type === "focus") {
      setFocusedIndex((index) => (index + 1) % feeds.length);
      return;
    }
    setPage((value) => (value + 1) % pageCount);
  }, [feeds.length, mode.type, pageCount]);

  const goPrev = useCallback(() => {
    if (feeds.length === 0) return;
    if (mode.type === "focus") {
      setFocusedIndex((index) => (index - 1 + feeds.length) % feeds.length);
      return;
    }
    setPage((value) => (value - 1 + pageCount) % pageCount);
  }, [feeds.length, mode.type, pageCount]);

  function selectGroup(size: GroupSize) {
    userChose.current = true;
    const index = mode.type === "focus" ? safeFocus : safePage * mode.size;
    setMode({ type: "group", size });
    setPage(Math.floor(index / size));
    setMenuOpen(false);
  }

  function selectFocus(index = currentIndex) {
    userChose.current = true;
    setFocusedIndex(Math.min(Math.max(0, index), Math.max(0, feeds.length - 1)));
    setMode({ type: "focus" });
    setMenuOpen(false);
  }

  useEffect(() => {
    if (userChose.current) return;
    if (feeds.length <= 1) {
      setMode({ type: "focus" });
      return;
    }
    setMode({ type: "group", size: wide ? 4 : 2 });
  }, [feeds.length, wide]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (menuOpen) {
        if (event.key === "Escape") {
          event.preventDefault();
          setMenuOpen(false);
        }
        return;
      }
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowRight" ||
        event.key === "PageDown"
      ) {
        event.preventDefault();
        goNext();
      } else if (
        event.key === "ArrowUp" ||
        event.key === "ArrowLeft" ||
        event.key === "PageUp"
      ) {
        event.preventDefault();
        goPrev();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, menuOpen]);

  const indicator =
    mode.type === "focus"
      ? `${safeFocus + 1}/${feeds.length}`
      : `${safePage + 1}/${pageCount}`;
  const layout = layoutTemplate(pageSize, wide);
  const groupLabel =
    mode.type === "focus"
      ? t.cameras.closeUp
      : t.cameras.group.replace("{size}", String(mode.size));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-border bg-surface px-3 text-xs font-semibold tracking-wide text-foreground uppercase hover:border-accent sm:h-10"
        >
          <HamburgerIcon open={menuOpen} />
          {groupLabel}
        </button>
        {menuOpen ? (
          <div
            role="menu"
            aria-label={t.cameras.groupsLabel}
            className="absolute left-0 top-full z-30 mt-1 max-h-[min(24rem,70dvh)] min-w-52 overflow-y-auto rounded-sm border border-border bg-background shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
          >
            <p className="px-3 pt-3 pb-1 text-[0.65rem] font-medium tracking-[0.28em] text-muted uppercase">
              {t.cameras.groupsOf}
            </p>
            {GROUP_SIZES.map((size) => {
              const active = mode.type === "group" && mode.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  role="menuitem"
                  onClick={() => selectGroup(size)}
                  className={`flex min-h-11 w-full items-center justify-between px-3 py-2.5 text-left text-sm ${
                    active
                      ? "bg-accent text-background"
                      : "text-foreground hover:bg-surface"
                  }`}
                >
                  <span>{size}</span>
                  {active ? (
                    <span className="text-[0.65rem] tracking-widest">
                      {t.cameras.active}
                    </span>
                  ) : null}
                </button>
              );
            })}
            <div className="border-t border-border">
              <button
                type="button"
                role="menuitem"
                onClick={() => selectFocus()}
                className={`flex min-h-11 w-full items-center justify-between px-3 py-2.5 text-left text-sm ${
                  mode.type === "focus"
                    ? "bg-accent text-background"
                    : "text-foreground hover:bg-surface"
                }`}
              >
                <span>{t.cameras.closeUp}</span>
                {mode.type === "focus" ? (
                  <span className="text-[0.65rem] tracking-widest">
                    {t.cameras.active}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {feeds.length === 0 ? (
        <p className="flex min-h-[22rem] flex-1 items-center justify-center rounded-sm border border-border bg-[#07150f] text-sm text-muted sm:min-h-0">
          {t.cameras.empty}
        </p>
      ) : (
      <div
        className="grid min-h-[22rem] flex-1 touch-pan-y gap-1 sm:min-h-0"
        style={{
          gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
        }}
        onPointerDown={(event) => {
          swipe.current = { x: event.clientX, active: true, moved: false };
        }}
        onPointerMove={(event) => {
          if (!swipe.current.active) return;
          if (Math.abs(event.clientX - swipe.current.x) > 12) {
            swipe.current.moved = true;
          }
        }}
        onPointerUp={(event) => {
          if (!swipe.current.active) return;
          const dx = event.clientX - swipe.current.x;
          const moved = swipe.current.moved;
          swipe.current.active = false;
          if (!moved || Math.abs(dx) < 56 || !canCycle) return;
          if (dx < 0) goNext();
          else goPrev();
        }}
        onPointerCancel={() => {
          swipe.current.active = false;
        }}
      >
        {visible.map((camera, index) => {
          const absoluteIndex =
            mode.type === "focus" ? safeFocus : safePage * mode.size + index;
          return (
            <button
              key={camera.id}
              type="button"
              onClick={() => {
                if (swipe.current.moved) return;
                selectFocus(absoluteIndex);
              }}
              className="flex h-full min-h-0 min-w-0 w-full text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <CameraFeed camera={camera} liveLabel={liveLabel} />
            </button>
          );
        })}
        {Array.from({ length: emptySlots }, (_, index) => (
          <div
            key={`empty-${index}`}
            className="flex min-h-0 items-center justify-center rounded-sm border border-border/60 bg-[#07150f] text-[0.65rem] tracking-[0.18em] text-muted uppercase"
          >
            {t.cameras.emptySlot}
          </div>
        ))}
      </div>
      )}

      {canCycle ? (
        <div className="flex items-center justify-center gap-4 pb-1">
          <button
            type="button"
            onClick={goPrev}
            aria-label={
              mode.type === "focus" ? t.cameras.prevCamera : t.cameras.prevGroup
            }
            className="inline-flex size-12 items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-accent hover:text-accent sm:size-10"
          >
            <ChevronUp />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={
              mode.type === "focus" ? t.cameras.nextCamera : t.cameras.nextGroup
            }
            className="camera-wall-next inline-flex size-12 items-center justify-center rounded-sm border border-accent bg-accent text-background"
          >
            <ChevronDown />
          </button>
          <span className="min-w-12 text-center text-xs tracking-[0.18em] text-muted uppercase">
            {indicator}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <span className="relative inline-flex size-4 flex-col justify-center gap-[3px]" aria-hidden="true">
      <span
        className={`h-px w-4 bg-current transition ${open ? "translate-y-[4px] rotate-45" : ""}`}
      />
      <span className={`h-px w-4 bg-current transition ${open ? "opacity-0" : ""}`} />
      <span
        className={`h-px w-4 bg-current transition ${open ? "-translate-y-[4px] -rotate-45" : ""}`}
      />
    </span>
  );
}

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ChevronUp() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}
