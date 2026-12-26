import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Login } from "@/components/login";
import { isLocale } from "@/lib/locale";
import { safeNext } from "@/lib/next-path";
import { getViewer } from "@/server/auth";
import { googleEnabled } from "@/server/google";
import { getSetting, isDemoMode } from "@/server/settings";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: {
    title: "دخول",
    lead: "بلا كلمة سر: رقم هاتفك وتاريخ ميلادك يكفيان. جديد؟ أنشئ حسابك في دقيقة واحدة.",
  },
  fr: {
    title: "Connexion",
    lead: "Sans mot de passe : votre numéro et votre date de naissance suffisent. Nouveau ? Créez votre compte en une minute.",
  },
  en: {
    title: "Sign in",
    lead: "No password: your phone number and date of birth are enough. New here? Create your account in a minute.",
  },
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title } : {};
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next, error } = await searchParams;
  const safe = safeNext(next);
  const [viewer, removed] = await Promise.all([getViewer(), getSetting("demo_removed")]);
  if (viewer && safe) redirect(safe);
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-9 mt-3 max-w-xl text-lg text-ink-2">{copy[locale].lead}</p>
      <Login
        next={safe}
        demo={isDemoMode() && !removed}
        google={googleEnabled()}
        failed={error === "google"}
        wilayas={await listWilayas()}
      />
    </div>
  );
}
