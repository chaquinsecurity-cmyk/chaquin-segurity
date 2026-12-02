"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/locale-provider";

const CLIENT_PLANS = [
  "camaras",
  "residencial",
  "pyme",
  "empresarial",
  "integral",
] as const;
const PAYMENT_STATUSES = ["pagado", "pendiente", "vencido"] as const;
type ClientPlan = (typeof CLIENT_PLANS)[number];
type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const selectClass =
  "cursor-pointer border-0 bg-transparent p-0 text-sm text-zinc-800 outline-none";
const inputClass =
  "w-full min-h-11 border-b border-zinc-200 bg-transparent py-2 text-base text-zinc-800 outline-none placeholder:text-zinc-400";
const buttonClass =
  "text-sm text-zinc-800 underline-offset-4 hover:underline disabled:opacity-50";

export function ClientPlanSelect({
  leadId,
  plan,
}: {
  leadId: number;
  plan: string | null;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [value, setValue] = useState(plan ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function onChange(next: string) {
    setValue(next);
    if (!CLIENT_PLANS.includes(next as ClientPlan)) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, plan: next }),
      });
      if (!response.ok) {
        setError(true);
        return;
      }
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <select
        className={selectClass}
        value={value}
        disabled={busy}
        aria-label={t.admin.file.plan}
        onChange={(event) => void onChange(event.target.value)}
      >
        <option value="">{t.admin.file.planEmpty}</option>
        {CLIENT_PLANS.map((item) => (
          <option key={item} value={item}>
            {t.admin.file.plans[item]}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1 text-xs text-red-600">{t.admin.file.planError}</p>
      ) : null}
    </div>
  );
}

export function MarkPaidButton({ paymentId }: { paymentId: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onMark() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: paymentId }),
      });
      if (response.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className={buttonClass} disabled={busy} onClick={() => void onMark()}>
      {t.admin.file.markPaid}
    </button>
  );
}

export function ClientPaymentForm({ leadId }: { leadId: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [dueOn, setDueOn] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState<PaymentStatus>("pendiente");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId,
          dueOn,
          amount,
          method,
          status,
        }),
      });
      if (!response.ok) {
        setError(true);
        return;
      }
      setDueOn("");
      setAmount("");
      setMethod("");
      setStatus("pendiente");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-4 sm:grid-cols-4 sm:items-end" onSubmit={(event) => void onSubmit(event)}>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
          {t.admin.file.due}
        </span>
        <input
          type="date"
          required
          className={inputClass}
          value={dueOn}
          onChange={(event) => setDueOn(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
          {t.admin.file.amount}
        </span>
        <input
          type="text"
          inputMode="numeric"
          required
          placeholder="350000"
          className={inputClass}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
          {t.admin.file.method}
        </span>
        <input
          type="text"
          className={inputClass}
          placeholder="Nequi"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        />
      </label>
      <div className="flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
            {t.admin.file.paymentStatus}
          </span>
          <select
            className={selectClass}
            value={status}
            onChange={(event) => setStatus(event.target.value as PaymentStatus)}
          >
            {PAYMENT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {t.admin.file.pay[item]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClass} disabled={busy}>
          {busy ? t.common.loading : t.admin.file.savePayment}
        </button>
      </div>
      {error ? (
        <p className="sm:col-span-4 text-sm text-red-600" role="alert">
          {t.admin.file.paymentError}
        </p>
      ) : null}
    </form>
  );
}
