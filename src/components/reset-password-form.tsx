"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";

const fieldClass =
  "h-9 rounded-sm border border-white/40 bg-white/10 px-3 text-sm text-white outline-none focus:border-accent";
const buttonClass =
  "inline-flex h-9 w-full items-center justify-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase hover:bg-accent-strong disabled:opacity-60";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const auth = t.admin.auth;
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "done">(
    "idle",
  );

  if (!token) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-xs text-red-200">{auth.resetInvalid}</p>
        <a href="/control" className="text-xs text-white underline underline-offset-4">
          {auth.forgotBack}
        </a>
      </div>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    if (password !== confirm) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    try {
      const response = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirm }),
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setStatus("done");
      window.setTimeout(() => router.push("/control"), 1200);
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <p className="text-center text-xs text-accent" role="status">
        {auth.resetDone}
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={onSubmit}>
      <p className="text-center text-xs text-white/80">{auth.resetTitle}</p>
      <label className="flex flex-col gap-1.5 text-xs text-white/80">
        {auth.resetPassword}
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-xs text-white/80">
        {auth.resetConfirm}
        <input
          name="confirm"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          className={fieldClass}
        />
      </label>
      {status === "error" ? (
        <p className="text-xs text-red-200" role="alert">
          {auth.resetInvalid}
        </p>
      ) : null}
      <button type="submit" disabled={status === "loading"} className={buttonClass}>
        {status === "loading" ? auth.sending : auth.resetSave}
      </button>
      <a
        href="/control"
        className="text-center text-xs text-white/80 underline-offset-4 hover:underline"
      >
        {auth.forgotBack}
      </a>
    </form>
  );
}
