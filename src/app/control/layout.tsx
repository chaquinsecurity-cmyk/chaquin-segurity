import { connection } from "next/server";
import { DocumentLang } from "@/components/document-lang";
import { LocaleProvider } from "@/components/locale-provider";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const instant = false;

export default async function ControlLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const locale = await getRequestLocale();
  const t = getDictionary(locale);

  return (
    <LocaleProvider locale={locale} t={t}>
      <DocumentLang lang={locale} />
      <div className="flex min-h-dvh flex-1 flex-col bg-[#0c2318] text-[#eef6f0]">
        {children}
      </div>
    </LocaleProvider>
  );
}
