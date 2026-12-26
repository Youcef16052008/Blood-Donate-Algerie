"use client";

import { BellRing, Download, LogOut, Moon, Pencil, Smartphone, Sun, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { common } from "@/i18n/common";
import { api } from "@/lib/offline";
import type { Viewer } from "@/lib/types";
import { useApp } from "./providers";
import { Dialog, Spinner, Toggle } from "./ui";

const copy = {
  ar: {
    account: "حسابي",
    edit: "عدّل حسابي",
    language: "اللغة",
    theme: "المظهر",
    light: "فاتح",
    dark: "داكن",
    notifications: "الإشعارات",
    alerts: "التنبيهات",
    active: "نبّهني بالحالات القريبة المتوافقة",
    activeHint: "ضمن 15 كم أولًا، ثم أبعد إن بقي نقص.",
    platelets: "أقبل التبرّع بالصفائح",
    plateletsHint: "نحو ساعة ونصف. ضروري لمرضى السرطان والأطفال.",
    install: "ثبّت حياة DZ على هاتفك",
    push: "فعّل الإشعارات على هذا الهاتف",
    pushOn: "الإشعارات مفعّلة على هذا الهاتف",
    pushDenied: "الإشعارات محظورة في إعدادات المتصفح لهذا الموقع.",
    pushIos: "على آيفون: أضف حياة DZ إلى الشاشة الرئيسية أولًا، ثم افتحه من هناك.",
    pushNo: "هذا المتصفح لا يدعم الإشعارات. ستجد تنبيهاتك داخل التطبيق.",
    last: "تبرّعت خارج المنصة؟",
    lastHint: "سجّل التاريخ لنحسب موعدك القادم.",
    save: "سجّل",
    saved: "حُفظ.",
    noType: "حدّد زمرة دمك أولًا لتفعيل التنبيهات حسب توافقها.",
    data: "بياناتي",
    download: "نزّل كل بياناتي",
    remove: "احذف حسابي",
    removeTitle: "حذف الحساب نهائيًا؟",
    removeBody: "تُحذف طلباتك ورسائلك وتذاكرك وتاريخ تبرّعك. لا يمكن التراجع عن ذلك.",
    removeYes: "نعم، احذف كل شيء",
    logout: "خروج",
  },
  fr: {
    account: "Mon compte",
    edit: "Modifier mon compte",
    language: "Langue",
    theme: "Thème",
    light: "Clair",
    dark: "Sombre",
    notifications: "Notifications",
    alerts: "Alertes",
    active: "Me prévenir des cas proches et compatibles",
    activeHint: "À moins de 15 km d'abord, puis plus loin s'il manque des poches.",
    platelets: "J'accepte de donner des plaquettes",
    plateletsHint: "Environ une heure et demie. Indispensable en oncologie et en pédiatrie.",
    install: "Installer HayatDZ sur ce téléphone",
    push: "Activer les notifications sur ce téléphone",
    pushOn: "Notifications actives sur ce téléphone",
    pushDenied: "Les notifications sont bloquées dans les réglages du navigateur pour ce site.",
    pushIos: "Sur iPhone : ajoutez d'abord HayatDZ à l'écran d'accueil, puis ouvrez-le depuis là.",
    pushNo: "Ce navigateur ne gère pas les notifications. Vos alertes restent visibles dans l'app.",
    last: "Vous avez donné ailleurs ?",
    lastHint: "Notez la date pour calculer votre prochain don.",
    save: "Noter",
    saved: "Enregistré.",
    noType: "Renseignez d'abord votre groupe sanguin pour activer les alertes compatibles.",
    data: "Mes données",
    download: "Télécharger mes données",
    remove: "Supprimer mon compte",
    removeTitle: "Supprimer définitivement le compte ?",
    removeBody: "Vos demandes, messages, billets et dates de don seront effacés. C'est irréversible.",
    removeYes: "Oui, tout supprimer",
    logout: "Déconnexion",
  },
  en: {
    account: "My account",
    edit: "Edit my account",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    notifications: "Notifications",
    alerts: "Alerts",
    active: "Warn me about nearby compatible cases",
    activeHint: "Within 15 km first, then farther if bags are still missing.",
    platelets: "I agree to donate platelets",
    plateletsHint: "About an hour and a half. Essential in oncology and pediatrics.",
    install: "Install HayatDZ on this phone",
    push: "Enable notifications on this phone",
    pushOn: "Notifications on for this phone",
    pushDenied: "Notifications are blocked in this site's browser settings.",
    pushIos: "On iPhone: first add HayatDZ to your home screen, then open it from there.",
    pushNo: "This browser does not support notifications. Your alerts stay visible in the app.",
    last: "Donated somewhere else?",
    lastHint: "Note the date to compute your next donation.",
    save: "Save it",
    saved: "Saved.",
    noType: "Set your blood type first to enable compatible alerts.",
    data: "My data",
    download: "Download my data",
    remove: "Delete my account",
    removeTitle: "Delete the account for good?",
    removeBody: "Your requests, messages, tickets and donation dates will be erased. This cannot be undone.",
    removeYes: "Yes, delete everything",
    logout: "Sign out",
  },
};

const toKey = (base64: string) => {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

type InstallPrompt = Event & { prompt: () => Promise<void> };

function InstallButton() {
  const { locale } = useApp();
  const [offer, setOffer] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallPrompt);
    };
    const done = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (!offer) return null;
  return (
    <button type="button" className="btn btn-soft justify-self-start" onClick={() => void offer.prompt()}>
      <Smartphone className="size-5" aria-hidden="true" />
      {copy[locale].install}
    </button>
  );
}

function PushSwitch() {
  const { locale, fail } = useApp();
  const t = copy[locale];
  const [state, setState] = useState<"checking" | "off" | "on" | "denied" | "ios" | "none">("checking");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState(/iphone|ipad/i.test(navigator.userAgent) ? "ios" : "none");
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("none"));
  }, []);

  async function enable() {
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const [{ publicKey }, reg] = await Promise.all([api<{ publicKey: string }>("/api/push"), navigator.serviceWorker.ready]);
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) });
      await api("/api/push", { body: sub.toJSON() });
      setState("on");
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking") return null;
  if (state === "off") {
    return (
      <button type="button" className="btn btn-teal justify-self-start" onClick={() => void enable()} disabled={busy}>
        {busy ? <Spinner /> : <BellRing className="size-5" aria-hidden="true" />}
        {t.push}
      </button>
    );
  }
  return (
    <p className={state === "on" ? "flex items-center gap-2 font-semibold text-teal" : "text-ink-2"}>
      {state === "on" && <BellRing className="size-5" aria-hidden="true" />}
      {{ on: t.pushOn, denied: t.pushDenied, ios: t.pushIos, none: t.pushNo }[state]}
    </p>
  );
}

/** Language choice, same switch as the header but also offered here in Paramètres. */
function LanguageChoice() {
  const { locale } = useApp();
  const pathname = usePathname();
  const base = pathname.replace(/^\/(ar|fr|en)/, "") || "";
  const items = [
    { l: "ar" as const, label: "عربية" },
    { l: "fr" as const, label: "FR" },
    { l: "en" as const, label: "EN" },
  ];
  return (
    <div className="grid max-w-md grid-cols-3 gap-2.5 pt-3" aria-label={copy[locale].language}>
      {items.map((item) => (
        <a
          key={item.l}
          href={`/${item.l}${base}`}
          hrefLang={item.l}
          lang={item.l}
          aria-current={locale === item.l ? "true" : undefined}
          onClick={(e) => {
            document.cookie = `NEXT_LOCALE=${item.l}; path=/; max-age=31536000; samesite=lax`;
            document.cookie = `hz_lang=${item.l}; path=/; max-age=31536000; samesite=lax`;
            e.currentTarget.href = `/${item.l}${base}${window.location.search}`;
          }}
          className={`btn ${locale === item.l ? "btn-primary" : "btn-line"}`}
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}

const subscribeTheme = (onStoreChange: () => void) => {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readTheme = (): "light" | "dark" => (document.documentElement.classList.contains("dark") ? "dark" : "light");
const readThemeServer = (): "light" | "dark" => "light";

/** Light/dark choice — same storage keys as the header ThemeToggle. */
function ThemeChoice() {
  const { locale } = useApp();
  const t = copy[locale];
  const mode = useSyncExternalStore(subscribeTheme, readTheme, readThemeServer);

  function choose(next: "light" | "dark") {
    try {
      localStorage.setItem("hayatdz-theme", next);
    } catch {
      // ignore storage failures
    }
    document.documentElement.classList.toggle("dark", next === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "dark" ? "#0b1120" : "#ffffff");
  }

  return (
    <div className="grid max-w-md grid-cols-2 gap-2.5 pt-3" aria-label={t.theme}>
      <button type="button" aria-pressed={mode === "light"} onClick={() => choose("light")} className={`btn ${mode === "light" ? "btn-primary" : "btn-line"}`}>
        <Sun className="size-5 shrink-0" aria-hidden="true" />
        {t.light}
      </button>
      <button type="button" aria-pressed={mode === "dark"} onClick={() => choose("dark")} className={`btn ${mode === "dark" ? "btn-primary" : "btn-line"}`}>
        <Moon className="size-5 shrink-0" aria-hidden="true" />
        {t.dark}
      </button>
    </div>
  );
}

/** Settings live on their own page, separate from the account summary (/me). */
export function AccountSettings({ me }: { me: Viewer }) {
  const { locale, now, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  const [active, setActive] = useState(me.isDonorActive);
  const [platelets, setPlatelets] = useState(me.givesPlatelets);
  const [last, setLast] = useState("");
  const [confirm, setConfirm] = useState(false);

  async function patch(body: Record<string, unknown>) {
    try {
      await api("/api/me", { method: "PATCH", body });
      say(t.saved);
      router.refresh();
    } catch (error) {
      fail(error);
    }
  }

  async function leave(erase: boolean) {
    try {
      await (erase ? api("/api/me", { method: "DELETE", body: {} }) : api("/api/auth/logout", { method: "POST", body: {} }));
      navigator.serviceWorker?.controller?.postMessage({ type: "forget" });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload drops every personal page from memory
      window.location.assign(`/${locale}`);
    } catch (error) {
      fail(error);
    }
  }

  const heading = "mb-2 border-b-2 border-ink pb-2 text-xl";
  return (
    <div className="grid max-w-2xl content-start gap-10">
      <div className="flex flex-wrap gap-2.5">
        <Link href={`/${locale}/me`} className="btn btn-line">
          <UserRound className="size-5" aria-hidden="true" />
          {t.account}
        </Link>
        <Link href={`/${locale}/welcome`} className="btn btn-line">
          <Pencil className="size-5" aria-hidden="true" />
          {t.edit}
        </Link>
      </div>

      <section>
        <h2 className={heading}>{t.language}</h2>
        <LanguageChoice />
      </section>

      <section>
        <h2 className={heading}>{t.theme}</h2>
        <ThemeChoice />
      </section>

      <section>
        <h2 className={heading}>{t.notifications}</h2>
        <div className="grid gap-5 pt-3">
          <PushSwitch />
          <InstallButton />
        </div>
      </section>

      <section>
        <h2 className={heading}>{t.alerts}</h2>
        {me.bloodType ? (
          <div className="grid gap-5 pt-3">
            <Toggle
              label={t.active}
              hint={t.activeHint}
              checked={active}
              onChange={(v) => {
                setActive(v);
                void patch({ isDonorActive: v });
              }}
            />
            <Toggle
              label={t.platelets}
              hint={t.plateletsHint}
              checked={platelets}
              onChange={(v) => {
                setPlatelets(v);
                void patch({ givesPlatelets: v });
              }}
            />
            <form
              className="border-t border-line pt-5"
              onSubmit={(e) => {
                e.preventDefault();
                void patch({ lastDonationAt: last });
              }}
            >
              <label htmlFor="last" className="font-semibold">
                {t.last}
              </label>
              <p className="text-sm text-ink-3">{t.lastHint}</p>
              <div className="mt-2 flex gap-2">
                <input
                  id="last"
                  type="date"
                  className="control"
                  required
                  max={new Date(now).toISOString().slice(0, 10)}
                  value={last}
                  onChange={(e) => setLast(e.target.value)}
                />
                <button type="submit" className="btn btn-soft shrink-0">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="grid gap-3 pt-3">
            <p className="text-ink-2">{t.noType}</p>
            <Link href={`/${locale}/welcome`} className="btn btn-primary justify-self-start">
              <Pencil className="size-5" aria-hidden="true" />
              {t.edit}
            </Link>
          </div>
        )}
      </section>

      <section>
        <h2 className={heading}>{t.data}</h2>
        <div className="flex flex-wrap gap-2.5 pt-3">
          <a href="/api/me/export" className="btn btn-line" download>
            <Download className="size-5" aria-hidden="true" />
            {t.download}
          </a>
          <button type="button" className="btn btn-line" onClick={() => void leave(false)}>
            <LogOut className="size-5 rtl:-scale-x-100" aria-hidden="true" />
            {t.logout}
          </button>
          <button type="button" className="btn text-crimson hover:bg-rose" onClick={() => setConfirm(true)}>
            <Trash2 className="size-5" aria-hidden="true" />
            {t.remove}
          </button>
        </div>
      </section>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title={t.removeTitle}>
        <p className="text-ink-2">{t.removeBody}</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-primary" onClick={() => void leave(true)}>
            {t.removeYes}
          </button>
          <button type="button" className="btn btn-line" onClick={() => setConfirm(false)}>
            {common[locale].cancel}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
