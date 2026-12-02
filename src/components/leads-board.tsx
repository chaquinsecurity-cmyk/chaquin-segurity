"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientFormShare } from "@/components/client-form-share";
import { useI18n } from "@/components/locale-provider";
import { localeDateTag, type Locale } from "@/lib/i18n/config";
import {
  LEAD_STATUSES,
  type LeadListItem,
  type LeadStatus,
} from "@/lib/lead-status";

function formatLeadDate(value: string, locale: Locale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(localeDateTag[locale], {
    dateStyle: "medium",
    timeZone: "America/Bogota",
  }).format(date);
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

type LeadsBoardProps = {
  leads: LeadListItem[];
  canManage?: boolean;
};

const thClass =
  "px-3 py-3 text-left text-xs font-medium text-zinc-400 uppercase whitespace-nowrap";
const tdClass = "px-3 py-4 align-middle text-sm text-zinc-600 whitespace-nowrap";

export function LeadsBoard({
  leads: initialLeads,
  canManage = true,
}: LeadsBoardProps) {
  const { locale, t } = useI18n();
  const [leads, setLeads] = useState(initialLeads);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formShare, setFormShare] = useState<{
    name: string;
    phone: string;
    formUrl: string;
  } | null>(null);

  async function onStatusChange(id: number, status: LeadStatus) {
    const previous = leads;
    setLeads((rows) =>
      rows.map((row) => (row.id === id ? { ...row, status } : row)),
    );
    setPendingId(id);
    setError(null);
    setNotice(null);
    setFormShare(null);

    try {
      const response = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!response.ok) {
        setLeads(previous);
        setError(t.admin.statusError);
        return;
      }
      if (status === "cerrado") {
        const payload = (await response.json()) as {
          form?: {
            emailed: boolean;
            to: string | null;
            from: string;
            formUrl: string;
            phone?: string;
          };
        };
        const form = payload.form;
        const lead = previous.find((row) => row.id === id);
        if (form?.formUrl) {
          setFormShare({
            name: lead?.name ?? "",
            phone: form.phone || lead?.phone || "",
            formUrl: form.formUrl,
          });
        }
        if (form?.emailed && form.to) {
          setNotice(
            t.admin.formSent.replace("{email}", form.to).replace("{from}", form.from),
          );
        } else {
          setNotice(t.admin.formReady);
        }
      }
    } catch {
      setLeads(previous);
      setError(t.admin.statusError);
    } finally {
      setPendingId(null);
    }
  }

  async function onDelete(id: number) {
    const previous = leads;
    setPendingId(id);
    setError(null);

    try {
      const response = await fetch("/api/leads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) {
        setError(t.admin.deleteError);
        return;
      }
      setLeads((rows) => rows.filter((row) => row.id !== id));
      setConfirmingId(null);
    } catch {
      setLeads(previous);
      setError(t.admin.deleteError);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="flex w-full flex-col gap-8">
      {leads.length === 0 ? (
        <p className="text-left text-sm text-zinc-500">{t.admin.leadsEmpty}</p>
      ) : (
        <div className="w-full">
      {notice ? (
        <p className="mb-4 text-sm text-zinc-700" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {formShare ? (
        <div className="mb-4">
          <ClientFormShare
            name={formShare.name}
            phone={formShare.phone}
            formUrl={formShare.formUrl}
          />
        </div>
      ) : null}

      <ul className="flex flex-col divide-y divide-zinc-200 md:hidden">
        {leads.map((lead) => (
          <li key={lead.id} className="flex flex-col gap-3 py-5">
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/admin/clientes/${lead.id}`}
                className="min-w-0 text-base font-medium text-zinc-900"
              >
                {lead.name}
              </Link>
              {canManage ? (
                confirmingId === lead.id ? (
                <div className="flex shrink-0 items-center gap-3">
                  <button
                    type="button"
                    disabled={pendingId === lead.id}
                    onClick={() => onDelete(lead.id)}
                    className="min-h-11 text-sm text-red-600"
                  >
                    {pendingId === lead.id ? t.common.deleting : t.common.confirm}
                  </button>
                  <button
                    type="button"
                    disabled={pendingId === lead.id}
                    onClick={() => setConfirmingId(null)}
                    className="min-h-11 text-sm text-zinc-400"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={pendingId === lead.id}
                  onClick={() => setConfirmingId(lead.id)}
                  aria-label={t.common.delete}
                  className="inline-flex size-11 shrink-0 items-center justify-center text-zinc-400"
                >
                  <TrashIcon />
                </button>
              )
              ) : null}
            </div>
            <a className="text-sm text-zinc-600" href={`tel:${lead.phone}`}>
              {lead.phone}
            </a>
            {lead.email ? (
              <a className="break-all text-sm text-zinc-600" href={`mailto:${lead.email}`}>
                {lead.email}
              </a>
            ) : null}
            <p className="text-sm text-zinc-500">
              {formatLeadDate(lead.created_at, locale)}
            </p>
            <select
              aria-label={t.admin.statusOf.replace("{name}", lead.name)}
              value={
                LEAD_STATUSES.includes(lead.status as LeadStatus)
                  ? lead.status
                  : "nuevo"
              }
              disabled={pendingId === lead.id || !canManage}
              onChange={(event) =>
                onStatusChange(lead.id, event.target.value as LeadStatus)
              }
              className="min-h-11 cursor-pointer rounded-sm border border-zinc-200 bg-white px-3 text-sm text-zinc-700 outline-none disabled:opacity-60"
            >
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t.statuses[status]}
                </option>
              ))}
            </select>
            <Link
              href={`/admin/clientes/${lead.id}/camaras`}
              className="inline-flex min-h-11 items-center text-sm text-zinc-800 underline-offset-4"
            >
              {t.admin.viewCameras}
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-200">
              <th className={thClass}>{t.admin.colName}</th>
              <th className={thClass}>{t.admin.colEmail}</th>
              <th className={thClass}>{t.admin.colPhone}</th>
              <th className={thClass}>{t.admin.colDate}</th>
              <th className={thClass}>{t.admin.colStatus}</th>
              <th className={thClass}>{t.admin.viewCameras}</th>
              <th className={`${thClass} w-12 text-right`}>
                <span className="sr-only">{t.common.delete}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-b border-zinc-100">
                <td className={`${tdClass} font-medium text-zinc-900`}>
                  <Link
                    href={`/admin/clientes/${lead.id}`}
                    className="hover:underline"
                  >
                    {lead.name}
                  </Link>
                </td>
                <td className={tdClass}>
                  {lead.email ? (
                    <a className="hover:text-zinc-900" href={`mailto:${lead.email}`}>
                      {lead.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className={tdClass}>
                  <a className="hover:text-zinc-900" href={`tel:${lead.phone}`}>
                    {lead.phone}
                  </a>
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>
                  {formatLeadDate(lead.created_at, locale)}
                </td>
                <td className={tdClass}>
                  <select
                    aria-label={t.admin.statusOf.replace("{name}", lead.name)}
                    value={
                      LEAD_STATUSES.includes(lead.status as LeadStatus)
                        ? lead.status
                        : "nuevo"
                    }
                    disabled={pendingId === lead.id || !canManage}
                    onChange={(event) =>
                      onStatusChange(lead.id, event.target.value as LeadStatus)
                    }
                    className="cursor-pointer border-0 bg-transparent p-0 text-sm text-zinc-600 outline-none focus:text-zinc-900 disabled:opacity-60"
                  >
                    {LEAD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {t.statuses[status]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={tdClass}>
                  <Link
                    href={`/admin/clientes/${lead.id}/camaras`}
                    className="text-sm text-zinc-700 underline-offset-4 hover:text-zinc-900 hover:underline"
                  >
                    {t.admin.viewCameras}
                  </Link>
                </td>
                <td className={`${tdClass} text-right`}>
                  {canManage ? (
                    confirmingId === lead.id ? (
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={pendingId === lead.id}
                        onClick={() => onDelete(lead.id)}
                        className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        {pendingId === lead.id
                          ? t.common.deleting
                          : t.common.confirm}
                      </button>
                      <button
                        type="button"
                        disabled={pendingId === lead.id}
                        onClick={() => setConfirmingId(null)}
                        className="text-xs text-zinc-400 hover:text-zinc-700"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={pendingId === lead.id}
                      onClick={() => setConfirmingId(lead.id)}
                      aria-label={t.common.delete}
                      className="inline-flex size-8 items-center justify-center text-zinc-400 hover:text-red-600 disabled:opacity-50"
                    >
                      <TrashIcon />
                    </button>
                  )
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        </div>
      )}
    </div>
  );
}
