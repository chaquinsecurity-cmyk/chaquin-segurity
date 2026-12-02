"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";

type FormStatus = "idle" | "loading" | "error" | "success";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

type AdminLoginFormProps = {
  demoPassword: string | null;
};

export function AdminLoginForm({ demoPassword }: AdminLoginFormProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [status, setStatus] = useState<FormStatus>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? "").trim(),
          password: String(data.get("password") ?? ""),
        }),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      router.push("/admin");
      router.refresh();
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {demoPassword ? (
        <p className="rounded-sm border border-accent/40 bg-surface px-4 py-3 text-sm text-accent">
          {t.admin.demoAccess}
        </p>
      ) : null}

      <form
        className="flex flex-col gap-5"
        method="post"
        action="/api/admin/login"
        onSubmit={onSubmit}
      >
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.admin.email}
          <input
            name="email"
            type="email"
            autoComplete="username"
            className={fieldClass}
          />
          <span className="text-xs text-muted">{t.admin.emailHint}</span>
        </label>
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.admin.password}
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            defaultValue={demoPassword ?? ""}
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
            ? t.admin.entering
            : status === "success"
              ? t.admin.success
              : t.admin.enter}
        </button>
      </form>

      {status === "error" ? (
        <p className="text-sm text-red-300" role="alert">
          {t.admin.badPassword}
        </p>
      ) : null}

      {status === "success" ? (
        <p className="text-sm text-accent" role="status">
          {t.admin.opening}
        </p>
      ) : null}

      {demoPassword ? (
        <p className="text-xs leading-5 text-muted">
          {t.admin.demoHint.replace("{password}", demoPassword)}
        </p>
      ) : null}
    </div>
  );
}
