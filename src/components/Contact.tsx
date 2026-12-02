"use client";

import { useState, type FormEvent } from "react";
import { ContactDetails } from "@/components/contact-details";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type ContactProps = {
  t: Dictionary;
};

type FormStatus = "idle" | "loading" | "success" | "error";

const fieldClass =
  "h-12 rounded-sm border border-border bg-surface px-4 text-foreground outline-none focus:border-accent";

export function Contact({ t }: ContactProps) {
  const [status, setStatus] = useState<FormStatus>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("loading");

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          phone: String(data.get("phone") ?? ""),
          email: String(data.get("email") ?? ""),
          site_type: String(data.get("site_type") ?? ""),
          service: String(data.get("service") ?? ""),
          details: String(data.get("details") ?? ""),
        }),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contacto" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
            {t.contact.eyebrow}
          </p>
          <h2 className="mt-4 font-display text-3xl leading-tight font-medium sm:text-5xl">
            {t.contact.heading}
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-muted sm:text-lg sm:leading-8">
            {t.contact.body}
          </p>
          <ContactDetails
            className="mt-8 flex flex-col gap-4"
            emailLabel={t.contact.email}
            whatsappLabel={t.contact.whatsapp}
            message={t.contact.whatsappMessage}
          />
        </div>

        {status === "success" ? (
          <p className="self-center text-lg leading-8 text-foreground" role="status">
            {t.contact.success}
          </p>
        ) : (
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.name}
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.phone}
              <input
                name="phone"
                type="tel"
                required
                minLength={7}
                maxLength={40}
                autoComplete="tel"
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.email}
              <input
                name="email"
                type="email"
                autoComplete="email"
                className={fieldClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.siteType}
              <select name="site_type" className={fieldClass}>
                <option value="">{t.contact.select}</option>
                <option value="hogar">{t.contact.siteHome}</option>
                <option value="negocio">{t.contact.siteBusiness}</option>
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.service}
              <select name="service" className={fieldClass}>
                <option value="">{t.contact.select}</option>
                <option value="movil">{t.contact.serviceMobile}</option>
                <option value="camaras">{t.contact.serviceCameras}</option>
                <option value="portero">{t.contact.serviceDoorman}</option>
                <option value="diagnostico">{t.contact.serviceDiagnostic}</option>
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.contact.message}
              <textarea
                name="details"
                required
                minLength={4}
                maxLength={4000}
                rows={4}
                className="resize-y rounded-sm border border-border bg-surface px-4 py-3 text-foreground outline-none focus:border-accent"
              />
            </label>
            {status === "error" ? (
              <p className="text-sm text-accent" role="alert">
                {t.contact.error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={status === "loading"}
              className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent px-7 text-sm font-semibold tracking-wide text-background uppercase transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-70 sm:w-fit"
            >
              {status === "loading" ? t.contact.submitting : t.contact.cta}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
