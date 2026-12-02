import Link from "next/link";
import { ContactDetails } from "@/components/contact-details";
import { Logo } from "@/components/logo";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type SiteFooterProps = {
  lang: Locale;
  t: Dictionary;
};

export function SiteFooter({ lang, t }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p className="max-w-sm text-sm leading-6 text-muted">{t.footer.blurb}</p>
        <div className="flex flex-col gap-4 text-sm">
          <ContactDetails
            emailLabel={t.contact.email}
            whatsappLabel={t.contact.whatsapp}
            message={t.contact.whatsappMessage}
          />
          <Link
            href={`/${lang}#contacto`}
            className="text-foreground transition-colors hover:text-accent"
          >
            {t.footer.contact}
          </Link>
          <p className="text-muted">© 2026 CHAQUÍN SECURITY</p>
        </div>
      </div>
    </footer>
  );
}
