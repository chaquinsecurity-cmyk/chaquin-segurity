"use client";

import { useState } from "react";
import { useI18n } from "@/components/locale-provider";
import { clientFormMessage, clientWhatsAppHref } from "@/lib/company";

type ClientFormShareProps = {
  leadId?: number;
  name: string;
  phone: string;
  formUrl?: string | null;
};

export function ClientFormShare({
  leadId,
  name,
  phone,
  formUrl: initialUrl,
}: ClientFormShareProps) {
  const { t } = useI18n();
  const [formUrl, setFormUrl] = useState(initialUrl ?? "");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function ensureUrl() {
    if (formUrl) return formUrl;
    if (!leadId) return "";
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/form-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId }),
      });
      const payload = (await response.json()) as { formUrl?: string };
      if (!response.ok || !payload.formUrl) {
        setError(true);
        return "";
      }
      setFormUrl(payload.formUrl);
      return payload.formUrl;
    } catch {
      setError(true);
      return "";
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    const url = await ensureUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function openForm() {
    const url = await ensureUrl();
    if (!url) return;
    window.open(url, "_blank", "noreferrer");
  }

  async function openWhatsApp() {
    const url = await ensureUrl();
    if (!url) return;
    const href = clientWhatsAppHref(phone, clientFormMessage(name, url));
    if (!href) {
      setError(true);
      return;
    }
    window.open(href, "_blank", "noreferrer");
  }

  const whatsappReady = Boolean(clientWhatsAppHref(phone));
  const linkClass =
    "text-sm text-zinc-800 underline-offset-4 hover:underline disabled:opacity-50";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-4">
        {whatsappReady ? (
          <button type="button" className={linkClass} disabled={busy} onClick={() => void openWhatsApp()}>
            {t.admin.formWhatsApp}
          </button>
        ) : null}
        <button type="button" className={linkClass} disabled={busy} onClick={() => void copyLink()}>
          {copied ? t.admin.formCopied : t.admin.formCopy}
        </button>
        <button
          type="button"
          className={linkClass}
          disabled={busy}
          onClick={() => void openForm()}
        >
          {busy ? t.common.loading : t.admin.formOpen}
        </button>
      </div>
      {formUrl ? (
        <p className="break-all text-xs text-zinc-400">{formUrl}</p>
      ) : null}
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {t.admin.formShareError}
        </p>
      ) : null}
    </div>
  );
}
