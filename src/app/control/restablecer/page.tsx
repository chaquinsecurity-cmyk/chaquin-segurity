import { connection } from "next/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Logo } from "@/components/logo";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Restablecer contraseña — CHAQUÍN SECURITY",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/control/restablecer">) {
  await connection();
  const t = getDictionary(await getRequestLocale());
  const { token: tokenParam } = await searchParams;
  const token = Array.isArray(tokenParam) ? (tokenParam[0] ?? "") : (tokenParam ?? "");

  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col">
      <Image
        src="/hero-edificio.jpg"
        alt={t.hero.imageAlt}
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_28%] lg:object-[70%_center]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,22,16,0.45)_0%,rgba(8,22,16,0.28)_42%,rgba(8,22,16,0.5)_100%)]"
      />
      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <Logo size="lg" className="text-white" />
        <h1 className="sr-only">{t.admin.auth.resetTitle}</h1>
        <div className="mt-8 w-full max-w-[19rem]">
          <ResetPasswordForm token={token} />
        </div>
      </div>
    </main>
  );
}
