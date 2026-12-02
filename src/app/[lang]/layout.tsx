import type { Metadata } from "next";
import { DocumentLang } from "@/components/document-lang";
import { LocaleProvider } from "@/components/locale-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/SiteHeader";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale, locales } from "@/lib/i18n/config";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);

  return {
    description: t.meta.description,
  };
}

export default async function LangLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <LocaleProvider locale={lang} t={t}>
      <DocumentLang lang={lang} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-[calc(1rem+env(safe-area-inset-top,0px))] focus:left-4 focus:z-[100] focus:rounded-sm focus:bg-accent focus:px-3 focus:py-2 focus:text-background"
      >
        {t.skipToContent}
      </a>
      <SiteHeader lang={lang} t={t} />
      <main id="contenido" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter lang={lang} t={t} />
    </LocaleProvider>
  );
}
