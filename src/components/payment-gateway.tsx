"use client";

import { useEffect, useId, useState } from "react";
import { PaymentMethodIcon } from "@/components/payment-method-icons";
import { useI18n } from "@/components/locale-provider";
import { COMPANY_NAME, COMPANY_WHATSAPP_DISPLAY } from "@/lib/company";
import {
  PAYMENT_GATEWAY_THEME,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from "@/lib/payment-methods";

type PaymentGatewayProps = {
  method: PaymentMethod;
  planLabel: string;
  amountLabel: string;
  payerName: string;
  documentId: string;
  phone: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export function PaymentGateway({
  method,
  planLabel,
  amountLabel,
  payerName,
  documentId,
  phone,
  busy,
  onClose,
  onConfirm,
}: PaymentGatewayProps) {
  const { t } = useI18n();
  const copy = t.onboarding.gateway;
  const theme = PAYMENT_GATEWAY_THEME[method];
  const label = PAYMENT_METHOD_LABELS[method];
  const titleId = useId();
  const [payerPhone, setPayerPhone] = useState(phone);
  const [payerDocument, setPayerDocument] = useState(documentId);
  const [keyValue, setKeyValue] = useState(phone || documentId);
  const [step, setStep] = useState<"form" | "pay">("form");

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [busy, onClose]);

  const hint = copy.hints[method]
    .replace("{phone}", COMPANY_WHATSAPP_DISPLAY)
    .replace("{merchant}", COMPANY_NAME);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-6"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[min(94dvh,100%)] w-full max-w-md flex-col overflow-y-auto pb-[env(safe-area-inset-bottom,0px)] shadow-2xl sm:rounded-sm"
        style={{ background: theme.background, color: theme.text }}
        onClick={(event) => event.stopPropagation()}
      >
        <header
          className="flex items-center justify-between gap-3 px-5 py-4"
          style={{ background: theme.surface }}
        >
          <div className="flex items-center gap-3">
            <PaymentMethodIcon method={method} />
            <div>
              <p className="text-xs tracking-[0.18em] uppercase" style={{ color: theme.muted }}>
                {copy.eyebrow}
              </p>
              <h2 id={titleId} className="text-lg font-medium">
                {copy.title.replace("{method}", label)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="text-sm underline-offset-4 hover:underline disabled:opacity-50"
            style={{ color: theme.muted }}
          >
            {copy.close}
          </button>
        </header>

        <div className="flex flex-col gap-5 px-5 py-6">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase" style={{ color: theme.muted }}>
              {copy.amount}
            </p>
            <p className="mt-1 font-display text-4xl font-medium">{amountLabel}</p>
            <p className="mt-2 text-sm" style={{ color: theme.muted }}>
              {COMPANY_NAME} · {planLabel}
            </p>
          </div>

          <dl className="grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt style={{ color: theme.muted }}>{copy.merchant}</dt>
              <dd>{COMPANY_NAME}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt style={{ color: theme.muted }}>{copy.payer}</dt>
              <dd>{payerName || "—"}</dd>
            </div>
          </dl>

          {step === "form" ? (
            <div className="flex flex-col gap-3">
              {method === "nequi" || method === "davivienda" ? (
                <label className="flex flex-col gap-2 text-sm" style={{ color: theme.muted }}>
                  {copy.phone}
                  <input
                    value={payerPhone}
                    onChange={(event) => setPayerPhone(event.target.value)}
                    className="h-12 rounded-sm border-0 px-4 text-zinc-900 outline-none"
                    inputMode="tel"
                  />
                </label>
              ) : null}
              {method === "bancolombia" || method === "bbva" ? (
                <label className="flex flex-col gap-2 text-sm" style={{ color: theme.muted }}>
                  {copy.document}
                  <input
                    value={payerDocument}
                    onChange={(event) => setPayerDocument(event.target.value)}
                    className="h-12 rounded-sm border-0 px-4 text-zinc-900 outline-none"
                  />
                </label>
              ) : null}
              {method === "breb" ? (
                <label className="flex flex-col gap-2 text-sm" style={{ color: theme.muted }}>
                  {copy.key}
                  <input
                    value={keyValue}
                    onChange={(event) => setKeyValue(event.target.value)}
                    className="h-12 rounded-sm border-0 px-4 text-zinc-900 outline-none"
                  />
                </label>
              ) : null}
              <button
                type="button"
                onClick={() => setStep("pay")}
                className="mt-2 inline-flex h-12 items-center justify-center rounded-sm text-sm font-medium"
                style={{ background: theme.accent, color: theme.buttonText }}
              >
                {copy.continue}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-sm leading-6" style={{ color: theme.muted }}>
                {hint}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirm()}
                className="inline-flex h-12 items-center justify-center rounded-sm text-sm font-medium disabled:opacity-60"
                style={{ background: theme.accent, color: theme.buttonText }}
              >
                {busy ? copy.confirming : copy.confirm}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
