import { connection } from "next/server";
import { AdminNav } from "@/components/admin-nav";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleProvider } from "@/components/locale-provider";
import { Logo } from "@/components/logo";
import { DocumentLang } from "@/components/document-lang";
import { getAdminSession } from "@/lib/admin-auth";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

type AdminChromeProps = {
  children: React.ReactNode;
  action?: React.ReactNode;
};

export async function AdminChrome({ children, action }: AdminChromeProps) {
  await connection();
  const locale = await getRequestLocale();
  const t = getDictionary(locale);
  const session = await getAdminSession();

  return (
    <LocaleProvider locale={locale} t={t}>
      <DocumentLang lang={locale} />
      <div className="admin-light flex min-h-dvh flex-1 flex-col bg-white text-zinc-900">
        <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white pt-[env(safe-area-inset-top,0px)]">
          <div className="flex h-16 w-full items-center justify-between gap-2 px-4 sm:h-[4.25rem] sm:gap-3 sm:px-10">
            <a
              href={`/${locale}`}
              className="rounded-sm text-zinc-900 outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Logo mark={false} />
            </a>
            <div className="flex items-center gap-2 sm:gap-3">
              {session ? <AdminNav session={session} t={t} /> : null}
              <LanguageSwitcher current={locale} label={t.nav.languages} />
              <p className="hidden text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase sm:block">
                {t.admin.badge}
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
