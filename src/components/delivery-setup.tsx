"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";
import { COMPANY_EMAIL } from "@/lib/company";

const fieldClass =
  "h-9 rounded-sm border border-white/40 bg-white/10 px-3 text-sm text-white outline-none focus:border-accent";
const buttonClass =
  "inline-flex h-9 w-full items-center justify-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase hover:bg-accent-strong disabled:opacity-60";

type DeliverySetupProps = {
  mailConfigured: boolean;
  oauthReady: boolean;
  email: string;
};

export function DeliverySetup({
  mailConfigured,
  oauthReady,
  email: initialEmail,
}: DeliverySetupProps) {
  const { t } = useI18n();
  const copy = t.admin.auth.delivery;
  const mailCopy = t.admin.mail;
  const [mail, setMail] = useState(mailConfigured);
  const [email] = useState(initialEmail || COMPANY_EMAIL);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gmail = params.get("gmail");
    if (!gmail) return;
    window.history.replaceState({}, "", window.location.pathname);
    if (gmail === "connected") setMail(true);
    if (gmail === "denied") setNotice(mailCopy.denied);
    if (gmail === "error" || gmail === "setup") setNotice(mailCopy.error);
  }, [mailCopy.denied, mailCopy.error]);

  async function saveMail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setNotice(null);
    try {
      const response = await fetch("/api/admin/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setStatus("error");
        setNotice(mailCopy.invalid);
        return;
      }
      setPassword("");
      setMail(true);
      setStatus("idle");
    } catch {
      setStatus("error");
      setNotice(mailCopy.error);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {notice ? (
        <p className="text-center text-xs text-white/85" role="status">
          {notice}
        </p>
      ) : null}

      {mail ? (
        <p className="text-center text-xs text-white/80">
          {mailCopy.connected.replace("{email}", email)}
        </p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={saveMail}>
          <p className="text-center text-[0.65rem] font-semibold tracking-[0.28em] text-white/70 uppercase">
            {copy.mailTitle}
          </p>
          <p className="text-center text-xs leading-5 text-white/75">
            {copy.mailHint.replace("{email}", COMPANY_EMAIL)}
          </p>
          {oauthReady ? (
            <a href="/api/admin/gmail/connect" className={buttonClass}>
              {mailCopy.connect}
            </a>
          ) : (
            <>
              <a
                href="https://myaccount.google.com/signinoptions/twosv"
                target="_blank"
                rel="noreferrer"
                className="text-center text-xs text-white underline underline-offset-4"
              >
                {mailCopy.openGoogle}
              </a>
              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noreferrer"
                className="text-center text-xs text-white/80 underline underline-offset-4"
              >
                {mailCopy.openAppPasswords}
              </a>
              <label className="flex flex-col gap-1.5 text-xs text-white/80">
                {mailCopy.password}
                <input
                  type="password"
                  autoComplete="off"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <button type="submit" disabled={status === "saving"} className={buttonClass}>
                {status === "saving" ? mailCopy.connecting : mailCopy.connect}
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
