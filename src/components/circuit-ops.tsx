"use client";

import { useState } from "react";
import { useI18n } from "@/components/locale-provider";
import type { AccessGrant, ClientIncident } from "@/lib/incidents";

export function CircuitOps({
  leadId,
  incidents: initialIncidents,
  grants: initialGrants,
}: {
  leadId: number;
  incidents: ClientIncident[];
  grants: AccessGrant[];
}) {
  const { t, locale } = useI18n();
  const copy = t.admin.ops;
  const [note, setNote] = useState("");
  const [incidents, setIncidents] = useState(initialIncidents);
  const [grants, setGrants] = useState(initialGrants);
  const [busy, setBusy] = useState(false);
  const [granted, setGranted] = useState(false);

  async function saveIncident(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/admin/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: leadId, note }),
      });
      const payload = (await response.json()) as { incident?: ClientIncident };
      if (response.ok && payload.incident) {
        setIncidents((rows) => [payload.incident as ClientIncident, ...rows]);
        setNote("");
      }
    } finally {
      setBusy(false);
    }
  }

  async function authorize() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: leadId }),
      });
      const payload = (await response.json()) as { grant?: AccessGrant };
      if (response.ok && payload.grant) {
        setGrants((rows) => [payload.grant as AccessGrant, ...rows]);
        setGranted(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 border-t border-border/60 pt-4 lg:grid-cols-2">
      <section>
        <h2 className="text-xs font-medium tracking-[0.28em] text-muted uppercase">
          {copy.incidents}
        </h2>
        <p className="mt-1 text-sm text-muted">{copy.incidentHint}</p>
        <form className="mt-3 flex flex-col gap-2" onSubmit={saveIncident}>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            placeholder={copy.incidentPlaceholder}
            className="rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={busy || note.trim().length < 2}
            className="inline-flex h-10 w-fit items-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase disabled:opacity-50"
          >
            {copy.saveIncident}
          </button>
        </form>
        {incidents.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{copy.noIncidents}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {incidents.map((item) => (
              <li key={item.id} className="text-sm">
                <p className="text-foreground">{item.note}</p>
                <p className="mt-1 text-xs text-muted">
                  {item.author} · {formatWhen(item.created_at, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="text-xs font-medium tracking-[0.28em] text-muted uppercase">
          {copy.grants}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={authorize}
          className="mt-3 inline-flex h-10 items-center rounded-sm border border-accent px-4 text-xs font-semibold tracking-wide text-accent uppercase"
        >
          {granted ? copy.authorizedNow : copy.authorize}
        </button>
        <ul className="mt-3 flex flex-col gap-2">
          {grants.map((item) => (
            <li key={item.id} className="text-sm text-muted">
              {item.note ?? copy.authorizedNow} · {item.granted_by} ·{" "}
              {formatWhen(item.created_at, locale)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function formatWhen(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}
