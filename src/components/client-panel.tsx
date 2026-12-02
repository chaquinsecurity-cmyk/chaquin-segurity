"use client";

import { useState } from "react";
import { CallSheet } from "@/components/call-sheet";
import { CameraWall } from "@/components/camera-wall";
import { ClientHistoryPlayer } from "@/components/client-history-player";
import { useI18n } from "@/components/locale-provider";
import type { CallContact } from "@/lib/call-contact-types";
import type { CameraFeedItem } from "@/lib/camera-types";
import type { ClientSupport } from "@/lib/client-support";

type ClientPanelProps = {
  clientName: string;
  cameras: CameraFeedItem[];
  support: ClientSupport;
  contacts?: CallContact[];
};

type Tab = "live" | "history";

export function ClientPanel({
  clientName,
  cameras,
  support,
  contacts = [],
}: ClientPanelProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("live");

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
            {t.client.panelEyebrow}
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium sm:text-3xl">
            {clientName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <CallSheet contacts={contacts} variant="dark" />
          <button
            type="button"
            onClick={() => setTab("live")}
            className={`inline-flex h-11 min-w-[7rem] flex-1 items-center justify-center rounded-sm px-4 text-xs font-semibold tracking-wide uppercase sm:h-10 sm:flex-none ${
              tab === "live"
                ? "bg-accent text-background"
                : "border border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {t.client.live}
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`inline-flex h-11 min-w-[7rem] flex-1 items-center justify-center rounded-sm px-4 text-xs font-semibold tracking-wide uppercase sm:h-10 sm:flex-none ${
              tab === "history"
                ? "bg-accent text-background"
                : "border border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {t.client.history}
          </button>
        </div>
      </div>

      {tab === "live" ? (
        <CameraWall cameras={cameras} liveLabel={t.client.liveLabel} />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <ClientHistoryPlayer cameras={cameras} support={support} />
        </div>
      )}
    </div>
  );
}
