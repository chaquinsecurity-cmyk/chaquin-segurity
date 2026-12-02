"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";
import { DEMO_CLIENT } from "@/lib/client-demo";

type FormStatus = "idle" | "loading" | "error" | "success";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

export function ClientLoginForm() {
  const router = useRouter();
  const { t } = useI18n();
  const [status, setStatus] = useState<FormStatus>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");

    try {
      const response = await fetch("/api/client/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          password: String(data.get("password") ?? ""),
        }),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      router.push("/clientes/panel");
      router.refresh();
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-sm border border-accent/40 bg-surface px-4 py-3 text-sm text-accent">
        {t.client.demoAccess}
      </p>

      <form
        className="flex flex-col gap-5"
        method="post"
        action="/api/client/login"
        onSubmit={onSubmit}
      >
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.client.email}
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            defaultValue={DEMO_CLIENT.email}
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.client.password}
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            defaultValue={DEMO_CLIENT.password}
            className={fieldClass}
          />
        </label>

        <button
          type="submit"
          disabled={status === "loading" || status === "success"}
          aria-busy={status === "loading"}
          className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background transition-colors hover:bg-accent-strong disabled:opacity-60"
        >
          {status === "loading"
            ? t.client.entering
            : status === "success"
              ? t.client.success
              : t.client.enter}
        </button>
      </form>

      {status === "error" ? (
        <p className="text-sm text-red-300" role="alert">
          {t.client.badCredentials}
        </p>
      ) : null}

      {status === "success" ? (
        <p className="text-sm text-accent" role="status">
          {t.client.opening}
        </p>
      ) : null}

      <p className="text-xs leading-5 text-muted">
        {t.client.demoHint
          .replace("{email}", DEMO_CLIENT.email)
          .replace("{password}", DEMO_CLIENT.password)}
      </p>
    </div>
  );
}
