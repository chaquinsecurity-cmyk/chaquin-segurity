import Link from "next/link";
import {
  ClientPaymentForm,
  ClientPlanSelect,
  MarkPaidButton,
} from "@/components/client-file-ops";
import { ClientFormShare } from "@/components/client-form-share";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { localeDateTag, type Locale } from "@/lib/i18n/config";
import type {
  ClientFile,
  LegalType,
  PaymentStatus,
} from "@/lib/client-file";
import { LEGAL_TYPES, PAYMENT_STATUSES } from "@/lib/client-file";

type ClientFileViewProps = {
  file: ClientFile;
  t: Dictionary;
  locale: Locale;
};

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

function isLegalType(value: string): value is LegalType {
  return LEGAL_TYPES.includes(value as LegalType);
}

function isPaymentStatus(value: string): value is PaymentStatus {
  return PAYMENT_STATUSES.includes(value as PaymentStatus);
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-zinc-800">{children}</dd>
    </div>
  );
}

export function ClientFileView({ file, t, locale }: ClientFileViewProps) {
  const { lead, profile, cameras, contacts, payments, formSubmitted } = file;
  const copy = t.admin.file;
  const legalKey = String(profile.legal_type);
  const legalType = isLegalType(legalKey)
    ? copy.types[legalKey]
    : legalKey || "—";
  const blank = "—";

  return (
    <div className="flex w-full flex-col gap-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-2xl font-medium tracking-tight break-words text-zinc-900 sm:text-4xl">
            {lead.name}
          </h1>
          {formSubmitted ? (
            <p className="mt-2 text-sm text-zinc-500">{legalType}</p>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">{copy.waitingForm}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link href="/admin" className="text-zinc-500 hover:text-zinc-900">
            {copy.back}
          </Link>
          <Link
            href={`/admin/clientes/${lead.id}/camaras`}
            className="text-zinc-800 underline-offset-4 hover:underline"
          >
            {copy.cameras}
          </Link>
        </div>
      </div>

      <section className="flex flex-col gap-3 border-b border-zinc-100 pb-8">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.sendForm}
        </h2>
        <p className="max-w-xl text-sm text-zinc-500">{copy.sendFormHint}</p>
        <ClientFormShare
          leadId={lead.id}
          name={lead.name}
          phone={lead.phone}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.identity}
        </h2>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={copy.legalType}>
            {formSubmitted ? legalType : blank}
          </Field>
          <Field
            label={
              profile.legal_type === "empresa" ? copy.company : copy.person
            }
          >
            {formSubmitted && profile.legal_name ? profile.legal_name : blank}
          </Field>
          <Field
            label={profile.legal_type === "empresa" ? copy.nit : copy.cedula}
          >
            {formSubmitted ? (profile.document_id ?? blank) : blank}
          </Field>
          <Field label={copy.address}>
            {formSubmitted
              ? [profile.address, profile.city].filter(Boolean).join(", ") ||
                blank
              : blank}
          </Field>
          <Field label={copy.phone}>
            <a href={`tel:${lead.phone}`} className="hover:text-zinc-900">
              {lead.phone}
            </a>
          </Field>
          <Field label={copy.email}>
            {lead.email ? (
              <a href={`mailto:${lead.email}`} className="hover:text-zinc-900">
                {lead.email}
              </a>
            ) : (
              "—"
            )}
          </Field>
        </dl>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.contract}
        </h2>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={copy.plan}>
            {formSubmitted ? (
              <ClientPlanSelect leadId={lead.id} plan={profile.plan} />
            ) : (
              blank
            )}
          </Field>
          <Field label={copy.devices}>
            {formSubmitted
              ? copy.deviceCount
                  .replace("{cameras}", String(cameras.cameras))
                  .replace("{doormen}", String(cameras.doormen))
              : blank}
          </Field>
          <Field label={copy.subscribed}>
            {formSubmitted
              ? formatDay(isoFromLead(lead.created_at), locale)
              : blank}
          </Field>
          <Field label={copy.contractStart}>
            {formSubmitted ? formatDay(profile.contract_start, locale) : blank}
          </Field>
        </dl>
        {formSubmitted && profile.notes ? (
          <p className="max-w-2xl text-sm leading-6 text-zinc-500">
            {profile.notes}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
            {copy.authorized}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">{copy.authorizedHint}</p>
        </div>
        {contacts.length === 0 ? (
          <p className="text-sm text-zinc-500">{copy.noContacts}</p>
        ) : (
          <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
            {contacts.map((person) => (
              <li
                key={person.id}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    {person.name}
                    {person.is_primary ? (
                      <span className="ml-2 text-xs font-normal tracking-[0.14em] text-zinc-400 uppercase">
                        {copy.primary}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {person.role ?? "—"}
                  </p>
                </div>
                <p className="text-sm text-zinc-500">
                  {person.phone ? (
                    <a href={`tel:${person.phone}`} className="hover:text-zinc-900">
                      {person.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                  {person.email ? ` · ${person.email}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.payments}
        </h2>
        {payments.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {formSubmitted ? copy.noPayments : copy.waitingForm}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    {copy.due}
                  </th>
                  <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    {copy.paidOn}
                  </th>
                  <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    {copy.amount}
                  </th>
                  <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    {copy.method}
                  </th>
                  <th className="py-3 pr-4 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase">
                    {copy.paymentStatus}
                  </th>
                  <th className="py-3 text-xs font-medium tracking-[0.14em] text-zinc-400 uppercase" />
                </tr>
              </thead>
              <tbody>
                {payments.map((item) => {
                  const statusKey = String(item.status);
                  const status = isPaymentStatus(statusKey)
                    ? copy.pay[statusKey]
                    : statusKey;
                  return (
                    <tr key={item.id} className="border-b border-zinc-100">
                      <td className="py-3 pr-4 text-sm text-zinc-700">
                        {formatDay(item.due_on, locale)}
                      </td>
                      <td className="py-3 pr-4 text-sm text-zinc-500">
                        {formatDay(item.paid_on, locale)}
                      </td>
                      <td className="py-3 pr-4 text-sm text-zinc-700">
                        {formatMoney(item.amount, locale)}
                      </td>
                      <td className="py-3 pr-4 text-sm text-zinc-500">
                        {item.method ?? "—"}
                      </td>
                      <td className="py-3 pr-4 text-sm text-zinc-700">{status}</td>
                      <td className="py-3 text-sm text-zinc-700">
                        {item.status !== "pagado" ? (
                          <MarkPaidButton paymentId={item.id} />
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {formSubmitted ? <ClientPaymentForm leadId={lead.id} /> : null}
      </section>
    </div>
  );
}

function isoFromLead(value: string | Date): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}
