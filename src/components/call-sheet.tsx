"use client";

import { useState } from "react";
import { useI18n } from "@/components/locale-provider";
import { telHref, type CallContact } from "@/lib/call-contact-types";

export function CallSheet({
  contacts,
  variant = "light",
}: {
  contacts: CallContact[];
  variant?: "light" | "dark";
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const copy = "ops" in t.admin ? t.admin.ops : null;
  const clientCopy = t.client;
  const title = copy?.callTitle ?? clientCopy.callTitle;
  const callLabel = copy?.call ?? clientCopy.call;
  const primaryLabel = copy?.primaryPhone ?? clientCopy.primaryPhone;
  const authLabel = copy?.authorizedPhones ?? clientCopy.authorizedPhones;
  const empty = copy?.noPhones ?? clientCopy.noPhones;

  const dark = variant === "dark";
  const buttonClass = dark
    ? "inline-flex h-10 items-center rounded-sm bg-accent px-4 text-xs font-semibold tracking-wide text-background uppercase"
    : "inline-flex h-10 items-center rounded-sm border border-zinc-200 bg-white px-4 text-xs font-semibold tracking-wide text-zinc-800 uppercase hover:border-zinc-400";

  const primary = contacts.filter((item) => item.primary);
  const rest = contacts.filter((item) => !item.primary);

  return (
    <div className="relative">
      <button type="button" className={buttonClass} onClick={() => setOpen((v) => !v)}>
        {callLabel}
      </button>
      {open ? (
        <div
          className={`absolute right-0 z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-sm border p-4 shadow-lg ${
            dark
              ? "border-border bg-[#0c2318] text-[#eef6f0]"
              : "border-zinc-200 bg-white text-zinc-900"
          }`}
        >
          <p className="text-xs font-medium tracking-[0.2em] uppercase opacity-60">
            {title}
          </p>
          {contacts.length === 0 ? (
            <p className="mt-3 text-sm opacity-70">{empty}</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {primary.length > 0 ? (
                <li>
                  <p className="text-[10px] tracking-[0.16em] uppercase opacity-50">
                    {primaryLabel}
                  </p>
                  {primary.map((item) => (
                    <CallRow key={item.phone} contact={item} />
                  ))}
                </li>
              ) : null}
              {rest.length > 0 ? (
                <li>
                  <p className="text-[10px] tracking-[0.16em] uppercase opacity-50">
                    {authLabel}
                  </p>
                  {rest.map((item) => (
                    <CallRow key={item.phone} contact={item} />
                  ))}
                </li>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function CallRow({ contact }: { contact: CallContact }) {
  return (
    <a
      href={telHref(contact.phone)}
      className="mt-1 flex flex-col text-sm hover:underline"
    >
      <span className="font-medium">{contact.name}</span>
      <span className="opacity-70">
        {contact.phone}
        {contact.role ? ` · ${contact.role}` : ""}
      </span>
    </a>
  );
}
