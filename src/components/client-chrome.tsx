import { connection } from "next/server";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleProvider } from "@/components/locale-provider";
import { Logo } from "@/components/logo";
import { DocumentLang } from "@/components/document-lang";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

type ClientChromeProps = {
  children: React.ReactNode;
  action?: React.ReactNode;
};

export async function ClientChrome({ children, action }: ClientChromeProps) {
  await connection();
  const locale = await getRequestLocale();
  const t = getDictionary(locale);

  return (
    <LocaleProvider locale={locale} t={t}>
      <DocumentLang lang={locale} />
      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:h-[4.25rem] sm:gap-3 sm:px-8">
            <a
              href={`/${locale}`}
              className="rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Logo />
            </a>
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSwitcher current={locale} label={t.nav.languages} />
              <p className="hidden text-xs font-medium tracking-[0.28em] text-accent uppercase sm:block">
                {t.client.badge}
              </p>
              {action}
            </div>
          </div>
        </header>
        {children}
      </div>
    </LocaleProvider>
  );
}
