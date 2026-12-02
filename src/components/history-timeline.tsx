"use client";

import { useCallback, useRef, type PointerEvent } from "react";
import { useI18n } from "@/components/locale-provider";
import {
  formatClockFromMinutes,
  MINUTES_IN_DAY,
  minutesFromMidnight,
} from "@/lib/client-history";
import type { RecordingEvent } from "@/lib/recording-event-types";

type HistoryTimelineProps = {
  orientation: "vertical" | "horizontal";
  minutes: number;
  events: RecordingEvent[];
  selectedId: number | null;
  onScrub: (minutes: number) => void;
  onSelectEvent: (event: RecordingEvent) => void;
};

const HOUR_TICKS = [0, 4, 8, 12, 16, 20, 24];

function percentFromMinutes(minutes: number) {
  return (minutes / MINUTES_IN_DAY) * 100;
}

export function HistoryTimeline({
  orientation,
  minutes,
  events,
  selectedId,
  onScrub,
  onSelectEvent,
}: HistoryTimelineProps) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const vertical = orientation === "vertical";

  const scrubFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = vertical
        ? (clientY - rect.top) / rect.height
        : (clientX - rect.left) / rect.width;
      onScrub(ratio * MINUTES_IN_DAY);
    },
    [onScrub, vertical],
  );

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    scrubFromPointer(event.clientX, event.clientY);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    scrubFromPointer(event.clientX, event.clientY);
  }

  const playhead = percentFromMinutes(minutes);

  return (
    <div
      className={`flex ${vertical ? "h-[min(32rem,70vh)] w-full gap-3" : "w-full flex-col gap-2"}`}
    >
      <div
        className={`relative text-[0.65rem] tracking-wide text-muted ${
          vertical
            ? "flex h-full w-10 flex-col justify-between py-0.5"
            : "flex w-full justify-between px-0.5"
        }`}
        aria-hidden="true"
      >
        {HOUR_TICKS.map((hour) => (
          <span key={hour}>{formatClockFromMinutes(hour * 60)}</span>
        ))}
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={t.history.timelineAria}
        aria-valuemin={0}
        aria-valuemax={MINUTES_IN_DAY - 1}
        aria-valuenow={minutes}
        aria-valuetext={formatClockFromMinutes(minutes)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
            event.preventDefault();
            onScrub(minutes - 1);
          }
          if (event.key === "ArrowDown" || event.key === "ArrowRight") {
            event.preventDefault();
            onScrub(minutes + 1);
          }
        }}
        className={`relative touch-none cursor-pointer rounded-sm border border-border bg-[#07150f] ${
          vertical ? "h-full w-12 flex-1" : "h-12 w-full"
        }`}
      >
        {events.map((item) => {
          const position = percentFromMinutes(minutesFromMidnight(item.occurred_at));
          const selected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={`${formatClockFromMinutes(minutesFromMidnight(item.occurred_at))} · ${t.events[item.kind]}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onSelectEvent(item);
              }}
              className={`absolute z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                selected
                  ? "border-background bg-accent-strong"
                  : "border-accent bg-accent/80 hover:bg-accent-strong"
              }`}
              style={
                vertical
                  ? { top: `${position}%`, left: "50%" }
                  : { left: `${position}%`, top: "50%" }
              }
            />
          );
        })}

        <span
          className="pointer-events-none absolute z-20 bg-accent"
          style={
            vertical
              ? {
                  top: `${playhead}%`,
                  left: 0,
                  right: 0,
                  height: 2,
                  transform: "translateY(-50%)",
                }
              : {
                  left: `${playhead}%`,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  transform: "translateX(-50%)",
                }
          }
        />
      </div>
    </div>
  );
}
