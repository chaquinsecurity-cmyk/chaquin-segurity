"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/components/locale-provider";
import { PaymentGateway } from "@/components/payment-gateway";
import { PaymentMethodIcon } from "@/components/payment-method-icons";
import type { ClientContact, ClientPlan, LegalType } from "@/lib/client-file";
import { localeDateTag } from "@/lib/i18n/config";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "@/lib/payment-methods";
import { PLAN_PRICES_COP } from "@/lib/plans";

const CLIENT_PLANS = [
  "camaras",
  "residencial",
  "pyme",
  "empresarial",
  "integral",
] as const;

type ContactDraft = {
  name: string;
  role: string;
  phone: string;
  email: string;
  is_primary: boolean;
};

type ClientOnboardingFormProps = {
  token: string;
  leadName: string;
  leadPhone: string;
  leadEmail: string | null;
  siteType: string | null;
  profile: {
    legal_type: string;
    legal_name: string;
    document_id: string | null;
    address: string | null;
    city: string | null;
    plan: string | null;
  } | null;
  contacts: ClientContact[];
};

const fieldClass =
  "h-12 rounded-sm border border-zinc-200 bg-white px-4 text-zinc-900 outline-none focus:border-zinc-900";

function emptyContact(primary = false): ContactDraft {
  return { name: "", role: "", phone: "", email: "", is_primary: primary };
}

export function ClientOnboardingForm({
  token,
  profile,
  contacts,
}: ClientOnboardingFormProps) {
  const { locale, t } = useI18n();
  const copy = t.onboarding;
  const defaultType: LegalType | "" =
    profile && (profile.legal_type === "empresa" || profile.legal_type === "persona")
      ? profile.legal_type
      : "";

  const initialContacts = useMemo(() => {
    if (contacts.length > 0) {
      return contacts.map((item, index) => ({
        name: item.name,
        role: item.role ?? "",
        phone: item.phone ?? "",
        email: item.email ?? "",
        is_primary: item.is_primary || index === 0,
      }));
    }
    return [emptyContact(true), emptyContact()];
  }, [contacts]);

  const [legalType, setLegalType] = useState<LegalType | "">(defaultType);
  const [legalName, setLegalName] = useState(profile?.legal_name ?? "");
  const [documentId, setDocumentId] = useState(profile?.document_id ?? "");
  const [address, setAddress] = useState(profile?.address ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [plan, setPlan] = useState<ClientPlan | "">(
    profile?.plan && CLIENT_PLANS.includes(profile.plan as ClientPlan)
      ? (profile.plan as ClientPlan)
      : "",
  );
  const [showPay, setShowPay] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");
  const [gateway, setGateway] = useState<PaymentMethod | null>(null);
  const [people, setPeople] = useState<ContactDraft[]>(initialContacts);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [payError, setPayError] = useState(false);

  function formatPrice(amount: number) {
    return new Intl.NumberFormat(localeDateTag[locale], {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function updatePerson(index: number, patch: Partial<ContactDraft>) {
    setPeople((rows) =>
      rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
  }

  async function submitContract(method: PaymentMethod | "") {
    if (!plan) {
      setPayError(true);
      return false;
    }
    setStatus("loading");
    setPayError(false);
    try {
      const response = await fetch(`/api/ficha/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legal_type: legalType,
          legal_name: legalName,
          document_id: documentId,
          address,
          city,
          plan,
          payment_method: method || null,
          contacts: people,
        }),
      });
      if (!response.ok) {
        setStatus("error");
        return false;
      }
      setStatus("success");
      setGateway(null);
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitContract(paymentMethod);
  }

  function openGateway(method: PaymentMethod) {
    if (!plan) {
      setPayError(true);
      setShowPay(true);
      return;
    }
    setPayError(false);
    setPaymentMethod(method);
    setGateway(method);
  }

  if (status === "success") {
    return (
      <p className="max-w-xl text-sm leading-6 text-zinc-600" role="status">
        {copy.success}
      </p>
    );
  }

  const selectedPlan = plan || null;

  return (
    <form className="flex max-w-3xl flex-col gap-8" onSubmit={onSubmit}>
      <div>
        <p className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.eyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-zinc-900">
          {copy.title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-500">{copy.body}</p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {t.admin.file.identity}
        </h2>
        <label className="flex flex-col gap-2 text-sm text-zinc-500">
          {copy.legalType}
          <select
            required
            value={legalType}
            onChange={(event) =>
              setLegalType(event.target.value as LegalType | "")
            }
            className={fieldClass}
          >
            <option value="">{copy.chooseType}</option>
            <option value="empresa">{t.admin.file.types.empresa}</option>
            <option value="persona">{t.admin.file.types.persona}</option>
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm text-zinc-500">
          {legalType === "empresa" ? copy.company : copy.person}
          <input
            required
            minLength={2}
            value={legalName}
            onChange={(event) => setLegalName(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-zinc-500">
          {legalType === "empresa" ? t.admin.file.nit : t.admin.file.cedula}
          <input
            required
            minLength={5}
            value={documentId}
            onChange={(event) => setDocumentId(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-zinc-500">
          {t.admin.file.address}
          <input
            required
            minLength={8}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-zinc-500">
          {copy.city}
          <input
            required
            minLength={2}
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className={fieldClass}
          />
        </label>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
            {copy.plan}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">{copy.pricesNote}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {CLIENT_PLANS.map((item) => {
            const selected = plan === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setPlan(item);
                  setPayError(false);
                }}
                className={`flex flex-col items-start gap-2 rounded-sm border px-4 py-4 text-left ${
                  selected
                    ? "border-zinc-900 bg-zinc-50"
                    : "border-zinc-200 hover:border-zinc-400"
                }`}
              >
                <span className="text-sm font-medium text-zinc-900">
                  {t.admin.file.plans[item]}
                </span>
                <span className="text-sm leading-5 text-zinc-500">
                  {copy.planBlurbs[item]}
                </span>
                <span className="mt-1 text-base font-medium text-zinc-900">
                  {formatPrice(PLAN_PRICES_COP[item])}
                  <span className="ml-1 text-sm font-normal text-zinc-500">
                    {copy.monthly}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
            {t.admin.file.authorized}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {t.admin.file.authorizedHint}
          </p>
        </div>
        {people.map((person, index) => (
          <div
            key={index}
            className="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2"
          >
            <label className="flex flex-col gap-2 text-sm text-zinc-500">
              {copy.contactName}
              <input
                required={index === 0}
                value={person.name}
                onChange={(event) =>
                  updatePerson(index, { name: event.target.value })
                }
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-zinc-500">
              {copy.contactRole}
              <input
                value={person.role}
                onChange={(event) =>
                  updatePerson(index, { role: event.target.value })
                }
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-zinc-500">
              {t.admin.file.phone}
              <input
                required={index === 0}
                value={person.phone}
                onChange={(event) =>
                  updatePerson(index, { phone: event.target.value })
                }
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-zinc-500">
              {t.admin.file.email}
              <input
                type="email"
                value={person.email}
                onChange={(event) =>
                  updatePerson(index, { email: event.target.value })
                }
                className={fieldClass}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-600 sm:col-span-2">
              <input
                type="checkbox"
                checked={person.is_primary}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setPeople((rows) =>
                    rows.map((row, rowIndex) => ({
                      ...row,
                      is_primary: checked
                        ? rowIndex === index
                        : rowIndex === index
                          ? false
                          : row.is_primary,
                    })),
                  );
                }}
              />
              {copy.primaryContact}
            </label>
          </div>
        ))}
        {people.length < 6 ? (
          <button
            type="button"
            onClick={() => setPeople((rows) => [...rows, emptyContact()])}
            className="w-fit text-sm text-zinc-500 hover:text-zinc-900"
          >
            {copy.addContact}
          </button>
        ) : null}
      </section>

      {status === "error" ? (
        <p className="text-sm text-red-600" role="alert">
          {copy.error}
        </p>
      ) : null}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            disabled={status === "loading" || !plan}
            className="inline-flex h-12 w-full items-center justify-center rounded-sm bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 sm:w-fit"
          >
            {status === "loading" ? copy.hiring : copy.hire}
          </button>
          <button
            type="button"
            onClick={() => setShowPay((open) => !open)}
            className="inline-flex h-12 w-full items-center justify-center rounded-sm border border-zinc-900 px-5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 sm:w-fit"
          >
            {copy.pay}
          </button>
        </div>
        {showPay ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-500">{copy.payHint}</p>
            {payError ? (
              <p className="text-sm text-red-600" role="alert">
                {copy.needPlan}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => openGateway(method)}
                    className={`inline-flex min-h-12 items-center gap-2 rounded-sm border px-3 py-2 text-sm ${
                      selected
                        ? "border-zinc-900 bg-zinc-50"
                        : "border-zinc-200 hover:border-zinc-400"
                    }`}
                  >
                    <PaymentMethodIcon method={method} />
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
      {gateway && selectedPlan ? (
        <PaymentGateway
          method={gateway}
          planLabel={t.admin.file.plans[selectedPlan]}
          amountLabel={formatPrice(PLAN_PRICES_COP[selectedPlan])}
          payerName={legalName}
          documentId={documentId}
          phone={people[0]?.phone ?? ""}
          busy={status === "loading"}
          onClose={() => setGateway(null)}
          onConfirm={async () => {
            await submitContract(gateway);
          }}
        />
      ) : null}
    </form>
  );
}
