"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";

type FormStatus = "idle" | "loading" | "error" | "success";
type Step = "login" | "register" | "otp" | "forgot";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

const compactFieldClass =
  "h-9 rounded-sm border border-white/40 bg-white/10 px-3 text-sm text-white outline-none focus:border-accent";

type AdminLoginFormProps = {
  demoPassword: string | null;
  canRegister: boolean;
  compact?: boolean;
  portal?: "control" | "staff";
  redirectTo?: string;
};

function errorMessage(t: ReturnType<typeof useI18n>["t"], code: string | null) {
  const auth = t.admin.auth;
  switch (code) {
    case "rate":
      return auth.rate;
    case "config":
      return auth.sendConfig;
    case "send":
      return auth.sendError;
    case "nophone":
      return auth.noPhone;
    case "closed":
      return auth.closed;
    case "forbidden":
      return auth.forbidden;
    case "email":
      return t.admin.ops.emailTaken;
    case "mismatch":
      return t.admin.auth.resetInvalid;
    default:
      return t.admin.badPassword;
  }
}

export function AdminLoginForm({
  demoPassword,
  canRegister,
  compact = false,
  portal = "staff",
  redirectTo = "/admin",
}: AdminLoginFormProps) {
  const router = useRouter();
  const { t } = useI18n();
  const auth = t.admin.auth;
  const [step, setStep] = useState<Step>(canRegister ? "register" : "login");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? "").trim(),
          phone: String(data.get("phone") ?? ""),
          password: String(data.get("password") ?? ""),
          channel: "email",
        }),
      });
      const payload = (await response.json()) as {
        needsOtp?: boolean;
        error?: string;
      };
      if (!response.ok) {
        setError(payload.error ?? "invalid");
        setStatus("error");
        return;
      }
      setStep("otp");
      setStatus("idle");
    } catch {
      setStatus("error");
      setError("send");
    }
  }

  async function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? "").trim(),
          password: String(data.get("password") ?? ""),
          channel: "email",
          portal,
        }),
      });
      const payload = (await response.json()) as {
        needsOtp?: boolean;
        error?: string;
      };
      if (payload.needsOtp) {
        setStep("otp");
        setError(payload.error ?? null);
        setStatus(payload.error ? "error" : "idle");
        return;
      }
      if (!response.ok) {
        setError(payload.error ?? "unauthorized");
        setStatus("error");
        return;
      }
      setStatus("success");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setStatus("error");
      setError("unauthorized");
    }
  }

  async function onVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/verify-otp", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: String(data.get("code") ?? "") }),
      });
      if (!response.ok) {
        setStatus("error");
        setError("otp");
        return;
      }
      setStatus("success");
      window.location.assign(redirectTo);
    } catch {
      setStatus("error");
      setError("otp");
    }
  }

  async function onForgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? "").trim(),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "send");
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setError("send");
      setStatus("error");
    }
  }

  async function resend() {
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/otp", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email" }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "send");
        setStatus("error");
        return;
      }
      setStatus("idle");
    } catch {
      setError("send");
      setStatus("error");
    }
  }

  const inputClass = compact ? compactFieldClass : fieldClass;
  const labelClass = compact
    ? "flex flex-col gap-1.5 text-xs text-white/80"
    : "flex flex-col gap-2 text-sm text-muted";
  const tabIdle = compact
    ? "border border-white/40 text-white/80"
    : "border border-border text-muted";
  const submitClass = compact
    ? "inline-flex h-9 w-full items-center justify-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase hover:bg-accent-strong disabled:opacity-60"
    : "inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background hover:bg-accent-strong disabled:opacity-60";

  return (
    <div className={compact ? "flex flex-col gap-4" : "flex flex-col gap-6"}>
      {canRegister && step !== "otp" && step !== "forgot" ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setStep("register");
              setError(null);
            }}
            className={`${compact ? "h-9 text-[0.65rem]" : "h-10 text-xs"} flex-1 rounded-sm font-semibold tracking-wide uppercase ${
              step === "register" ? "bg-accent text-background" : tabIdle
            }`}
          >
            {auth.register}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("login");
              setError(null);
            }}
            className={`${compact ? "h-9 text-[0.65rem]" : "h-10 text-xs"} flex-1 rounded-sm font-semibold tracking-wide uppercase ${
              step === "login" ? "bg-accent text-background" : tabIdle
            }`}
          >
            {t.admin.enter}
          </button>
        </div>
      ) : null}

      {step === "register" ? (
        <form className={compact ? "flex flex-col gap-3" : "flex flex-col gap-5"} onSubmit={onRegister}>
          <label className={labelClass}>
            {auth.name}
            <input name="name" required minLength={2} className={inputClass} />
          </label>
          <label className={labelClass}>
            {t.admin.colEmail}
            <input name="email" type="email" required autoComplete="username" className={inputClass} />
          </label>
          <label className={labelClass}>
            {auth.createPassword}
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={inputClass}
            />
          </label>
          <button type="submit" disabled={status === "loading"} className={submitClass}>
            {status === "loading" ? auth.sending : auth.createAccount}
          </button>
        </form>
      ) : null}

      {step === "login" ? (
        <form className={compact ? "flex flex-col gap-3" : "flex flex-col gap-5"} onSubmit={onLogin}>
          <label className={labelClass}>
            {t.admin.colEmail}
            <input name="email" type="email" required autoComplete="username" className={inputClass} />
          </label>
          <label className={labelClass}>
            {t.admin.password}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              defaultValue={demoPassword ?? ""}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className={submitClass}
          >
            {status === "loading" ? t.admin.entering : t.admin.enter}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("forgot");
              setError(null);
              setStatus("idle");
            }}
            className={
              compact
                ? "text-xs text-white/80 underline-offset-4 hover:underline"
                : "text-sm text-muted underline-offset-4 hover:underline"
            }
          >
            {auth.forgot}
          </button>
        </form>
      ) : null}

      {step === "forgot" ? (
        <form className={compact ? "flex flex-col gap-3" : "flex flex-col gap-5"} onSubmit={onForgot}>
          <p className={compact ? "text-xs text-white/80" : "text-sm text-muted"}>
            {auth.forgotHint}
          </p>
          <label className={labelClass}>
            {t.admin.colEmail}
            <input name="email" type="email" required autoComplete="username" className={inputClass} />
          </label>
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className={submitClass}
          >
            {status === "loading" ? auth.sending : auth.forgotSend}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("login");
              setError(null);
              setStatus("idle");
            }}
            className={
              compact
                ? "text-xs text-white/80 underline-offset-4 hover:underline"
                : "text-sm text-muted underline-offset-4 hover:underline"
            }
          >
            {auth.forgotBack}
          </button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className={compact ? "flex flex-col gap-3" : "flex flex-col gap-5"} onSubmit={onVerify}>
          <p className={compact ? "text-xs text-white/80" : "text-sm text-muted"}>
            {auth.codeSentEmail}
          </p>
          <label className={labelClass}>
            {auth.code}
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={6}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className={submitClass}
          >
            {status === "loading" ? t.admin.entering : auth.verify}
          </button>
          <button
            type="button"
            onClick={resend}
            disabled={status === "loading"}
            className={
              compact
                ? "text-xs text-white/80 underline-offset-4 hover:underline"
                : "text-sm text-muted underline-offset-4 hover:underline"
            }
          >
            {auth.resend}
          </button>
        </form>
      ) : null}

      {status === "error" ? (
        <p className={compact ? "text-xs text-red-200" : "text-sm text-red-600"} role="alert">
          {error === "otp"
            ? auth.badCode
            : error === "send" && step === "forgot"
              ? auth.forgotSendError
              : errorMessage(t, error)}
        </p>
      ) : null}

      {status === "success" ? (
        <p className="text-sm text-accent" role="status">
          {step === "forgot" ? auth.forgotSent : t.admin.opening}
        </p>
      ) : null}
    </div>
  );
}
