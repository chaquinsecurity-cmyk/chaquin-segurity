"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";

type FormStatus = "idle" | "loading" | "error" | "success";
type Step = "login" | "register" | "otp";
type Channel = "email" | "phone";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

type AdminLoginFormProps = {
  demoPassword: string | null;
  canRegister: boolean;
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
    default:
      return t.admin.badPassword;
  }
}

export function AdminLoginForm({
  demoPassword,
  canRegister,
  portal = "staff",
  redirectTo = "/admin",
}: AdminLoginFormProps) {
  const router = useRouter();
  const { t } = useI18n();
  const auth = t.admin.auth;
  const [step, setStep] = useState<Step>(canRegister ? "register" : "login");
  const [channel, setChannel] = useState<Channel>("email");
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
          channel,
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? "").trim(),
          password: String(data.get("password") ?? ""),
          channel,
          portal,
        }),
      });
      const payload = (await response.json()) as {
        needsOtp?: boolean;
        error?: string;
      };
      if (!response.ok) {
        setError(payload.error ?? "unauthorized");
        setStatus("error");
        return;
      }
      if (payload.needsOtp) {
        setStep("otp");
        setStatus("idle");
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: String(data.get("code") ?? "") }),
      });
      if (!response.ok) {
        setStatus("error");
        setError("otp");
        return;
      }
      setStatus("success");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setStatus("error");
      setError("otp");
    }
  }

  async function resend() {
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/admin/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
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

  const channelPicker = (
    <fieldset className="flex flex-col gap-2 text-sm text-muted">
      <legend>{auth.sendVia}</legend>
      <label className="flex items-center gap-2">
        <input
          type="radio"
          name="channel"
          checked={channel === "email"}
          onChange={() => setChannel("email")}
        />
        {auth.viaEmail}
      </label>
      <label className="flex items-center gap-2">
        <input
          type="radio"
          name="channel"
          checked={channel === "phone"}
          onChange={() => setChannel("phone")}
        />
        {auth.viaPhone}
      </label>
    </fieldset>
  );

  return (
    <div className="flex flex-col gap-6">
      {canRegister && step !== "otp" ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setStep("register");
              setError(null);
            }}
            className={`h-10 flex-1 rounded-sm text-xs font-semibold tracking-wide uppercase ${
              step === "register"
                ? "bg-accent text-background"
                : "border border-border text-muted"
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
            className={`h-10 flex-1 rounded-sm text-xs font-semibold tracking-wide uppercase ${
              step === "login"
                ? "bg-accent text-background"
                : "border border-border text-muted"
            }`}
          >
            {t.admin.enter}
          </button>
        </div>
      ) : null}

      {step === "register" ? (
        <form className="flex flex-col gap-5" onSubmit={onRegister}>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {auth.name}
            <input name="name" required minLength={2} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.admin.colEmail}
            <input name="email" type="email" required autoComplete="username" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {auth.phone}
            <input name="phone" type="tel" autoComplete="tel" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {auth.createPassword}
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={fieldClass}
            />
          </label>
          {channelPicker}
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background hover:bg-accent-strong disabled:opacity-60"
          >
            {status === "loading" ? auth.sending : auth.createAccount}
          </button>
        </form>
      ) : null}

      {step === "login" ? (
        <form className="flex flex-col gap-5" onSubmit={onLogin}>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.admin.colEmail}
            <input name="email" type="email" required autoComplete="username" className={fieldClass} />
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
          {channelPicker}
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background hover:bg-accent-strong disabled:opacity-60"
          >
            {status === "loading" ? t.admin.entering : t.admin.enter}
          </button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className="flex flex-col gap-5" onSubmit={onVerify}>
          <p className="text-sm text-muted">
            {channel === "phone" ? auth.codeSentPhone : auth.codeSentEmail}
          </p>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {auth.code}
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={6}
              className={fieldClass}
            />
          </label>
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-background hover:bg-accent-strong disabled:opacity-60"
          >
            {status === "loading" ? t.admin.entering : auth.verify}
          </button>
          <button
            type="button"
            onClick={resend}
            disabled={status === "loading"}
            className="text-sm text-muted underline-offset-4 hover:underline"
          >
            {auth.resend}
          </button>
        </form>
      ) : null}

      {status === "error" ? (
        <p className="text-sm text-red-600" role="alert">
          {error === "otp" ? auth.badCode : errorMessage(t, error)}
        </p>
      ) : null}

      {status === "success" ? (
        <p className="text-sm text-accent" role="status">
          {t.admin.opening}
        </p>
      ) : null}
    </div>
  );
}
