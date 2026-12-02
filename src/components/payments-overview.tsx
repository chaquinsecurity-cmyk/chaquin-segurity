import Link from "next/link";
import type { PaymentOverview } from "@/lib/client-file";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/client-file";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { localeDateTag, type Locale } from "@/lib/i18n/config";

function formatDay(value: string | null, locale: Locale): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeDateTag[locale], {
    dateStyle: "medium",
    timeZone: "America/Bogota",
  }).format(date);
}

function formatMoney(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(localeDateTag[locale], {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);
}

function isPaymentStatus(value: string): value is PaymentStatus {
  return PAYMENT_STATUSES.includes(value as PaymentStatus);
}

export function PaymentsOverview({
  payments,
  t,
  locale,
}: {
  payments: PaymentOverview[];
  t: Dictionary;
  locale: Locale;
}) {
  const copy = t.admin.file;
  const plans = copy.plans as Record<string, string>;

  if (payments.length === 0) {
    return <p className="text-sm text-zinc-500">{t.admin.ops.paymentsEmpty}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-zinc-200">
            <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
              {t.admin.colName}
            </th>
            <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
              {copy.plan}
            </th>
            <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
              {copy.due}
            </th>
            <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
              {copy.amount}
            </th>
            <th className="py-3 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
              {copy.paymentStatus}
            </th>
          </tr>
        </thead>
        <tbody>
          {payments.map((item) => {
            const statusKey = String(item.status);
            const status = isPaymentStatus(statusKey)
              ? copy.pay[statusKey]
              : statusKey;
            const plan = item.plan ? (plans[item.plan] ?? item.plan) : "—";
            return (
              <tr key={item.id} className="border-b border-zinc-100">
                <td className="py-3 pr-4 text-sm">
                  <Link
                    href={`/admin/clientes/${item.lead_id}`}
                    className="text-zinc-800 hover:underline"
                  >
                    {item.client_name}
                  </Link>
                </td>
                <td className="py-3 pr-4 text-sm text-zinc-500">{plan}</td>
                <td className="py-3 pr-4 text-sm text-zinc-700">
                  {formatDay(item.due_on, locale)}
                </td>
                <td className="py-3 pr-4 text-sm text-zinc-700">
                  {formatMoney(item.amount, locale)}
                </td>
                <td className="py-3 text-sm text-zinc-700">{status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
