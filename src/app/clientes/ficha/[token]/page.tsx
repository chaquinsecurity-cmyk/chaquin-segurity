import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocumentLang } from "@/components/document-lang";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ClientOnboardingForm } from "@/components/client-onboarding-form";
import { LocaleProvider } from "@/components/locale-provider";
import { Logo } from "@/components/logo";
import { getClientFile } from "@/lib/client-file";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { getOnboardingByToken } from "@/lib/onboarding";

export const instant = false;

export const metadata: Metadata = {
  title: "Formulario de cliente",
  robots: { index: false, follow: false },
};

export default async function ClientFichaPage({
  params,
}: PageProps<"/clientes/ficha/[token]">) {
  await connection();
  const { token } = await params;
  const record = await getOnboardingByToken(token);
  if (!record) notFound();

  const locale = await getRequestLocale();
  const t = getDictionary(locale);
  const submitted = Boolean(record.submitted_at);
  const file = submitted
    ? await getClientFile(record.lead.id, { seed: false })
    : null;

  return (
    <LocaleProvider locale={locale} t={t}>
      <DocumentLang lang={locale} />
      <div className="flex min-h-dvh flex-1 flex-col bg-white text-zinc-900">
        <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white pt-[env(safe-area-inset-top,0px)]">
          <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-10">
            <a href={`/${locale}`}>
              <Logo mark={false} />
            </a>
            <LanguageSwitcher current={locale} label={t.nav.languages} />
          </div>
        </header>
        <main className="flex flex-1 flex-col px-4 py-8 pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] sm:px-10 sm:py-12">
          <ClientOnboardingForm
            token={token}
            leadName={record.lead.name}
            leadPhone={record.lead.phone}
            leadEmail={record.lead.email}
            siteType={record.lead.site_type}
            profile={file?.profile ?? null}
            contacts={file?.contacts ?? []}
          />
        </main>
      </div>
    </LocaleProvider>
  );
}
