import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountSettings } from "@/components/account-settings";
import { isLocale } from "@/lib/locale";
import { pageViewer } from "@/server/auth";

const copy = {
  ar: { title: "الإعدادات", lead: "تنبيهاتك وبياناتك في مكان واحد، منفصلة عن صفحة حسابك." },
  fr: { title: "Paramètres", lead: "Vos alertes et vos données au même endroit, séparés de votre page compte." },
  en: { title: "Settings", lead: "Your alerts and your data in one place, separate from your account page." },
};
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title } : {};
}

export default async function SettingsPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const me = await pageViewer(locale, `/${locale}/settings`);
  const t = copy[locale];
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{t.title}</h1>
      <p className="mb-9 mt-3 max-w-xl text-lg text-ink-2">{t.lead}</p>
      <AccountSettings me={me} />
    </div>
  );
}
