"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";
import { COMPANY_EMAIL } from "@/lib/company";

type GmailConnectProps = {
  onConfigured?: () => void;
};

export function GmailConnect({ onConfigured }: GmailConnectProps) {
  const { t } = useI18n();
  const copy = t.admin.mail;
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [oauthReady, setOauthReady] = useState(false);
  const [email, setEmail] = useState(COMPANY_EMAIL);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("gmail");
    if (result) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    let cancelled = false;
    void fetch("/api/admin/mail")
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          payload: {
            configured?: boolean;
            ready?: boolean;
            email?: string;
          } | null,
        ) => {
          if (cancelled) return;
          const ready = Boolean(payload?.configured);
          setConfigured(ready);
          setOauthReady(Boolean(payload?.ready));
          if (payload?.email) setEmail(payload.email);
          if (result === "connected" && ready) onConfigured?.();
        },
      )
      .catch(() => {
        if (!cancelled) setConfigured(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function disconnect() {
    setStatus("saving");
    try {
      await fetch("/api/admin/gmail/disconnect", { method: "POST" });
      setConfigured(false);
      setEmail(COMPANY_EMAIL);
    } finally {
      setStatus("idle");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    try {
      const response = await fetch("/api/admin/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setPassword("");
      setConfigured(true);
      setEmail(COMPANY_EMAIL);
      setStatus("idle");
      onConfigured?.();
    } catch {
      setStatus("error");
    }
  }

  if (configured === null) {
    return <p className="text-sm text-zinc-400">{t.common.loading}</p>;
  }

  if (configured) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-zinc-600">
          {copy.connected.replace("{email}", email)}
        </p>
        <button
          type="button"
          disabled={status === "saving"}
          onClick={() => void disconnect()}
          className="w-fit text-sm text-zinc-400 hover:text-zinc-900 disabled:opacity-60"
        >
          {copy.disconnect}
        </button>
      </div>
    );
  }

  return (
    <form className="flex max-w-xl flex-col gap-3" onSubmit={onSubmit}>
      <div>
        <p className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.title}
        </p>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          {copy.hint.replace("{email}", COMPANY_EMAIL)}
        </p>
      </div>
      {oauthReady ? (
        <a
          href="/api/admin/gmail/connect"
          className="inline-flex h-12 w-fit items-center rounded-sm bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          {copy.connect}
        </a>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <a
              href="https://myaccount.google.com/signinoptions/twosv"
              target="_blank"
              rel="noreferrer"
              className="w-fit text-sm text-zinc-800 underline underline-offset-4"
            >
              {copy.openGoogle}
            </a>
            <a
              href="https://myaccount.google.com/apppasswords"
              target="_blank"
              rel="noreferrer"
              className="w-fit text-sm text-zinc-800 underline underline-offset-4"
            >
              {copy.openAppPasswords}
            </a>
          </div>
          <label className="flex flex-col gap-2 text-sm text-zinc-500">
            {copy.password}
            <input
              type="password"
              name="smtp"
              autoComplete="off"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-12 rounded-sm border border-zinc-200 bg-white px-4 text-zinc-900 outline-none focus:border-zinc-900"
            />
          </label>
          {status === "error" ? (
            <p className="text-sm text-red-600" role="alert">
              {copy.invalid}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={status === "saving"}
            className="inline-flex h-12 w-fit items-center rounded-sm bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {status === "saving" ? copy.connecting : copy.connect}
          </button>
        </>
      )}
    </form>
  );
}
