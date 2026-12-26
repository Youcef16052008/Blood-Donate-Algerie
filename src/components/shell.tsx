"use client";

import { CalendarHeart, CloudOff, Droplets, Hospital, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { common, errorText } from "@/i18n/common";
import { otherLocale, type Locale } from "@/lib/locale";
import { api, flushQueue, localDb, useOnline, usePoll, useQueue } from "@/lib/offline";
import { Logo } from "./bag";
import { useApp } from "./providers";

const copy = {
  ar: {
    home: "الرئيسية",
    tabs: { urgent: "مستعجل", centres: "المراكز", post: "انشر حالة", drives: "الحملات", me: "حسابي" },
    main: "التنقّل الرئيسي",
    offline: "راك بلا أنترنت — البيانات محفوظة، وأي خطوة تبعثها تتسجل وحدها كي ترجع الكونيكسيون.",
    waiting: (n: number) => `${n === 1 ? "عملية واحدة تنتظر" : n === 2 ? "عمليتان تنتظران" : `${n} عمليات تنتظر`} الشبكة`,
    fresh: "وصل تنبيه جديد.",
    failed: "لم يُقبل إجراء محفوظ:",
    discard: "تجاهل",
    sendNow: "أرسل الآن",
  },
  fr: {
    home: "Accueil",
    tabs: { urgent: "Urgent", centres: "Centres", post: "Demander", drives: "Collectes", me: "Compte" },
    main: "Navigation principale",
    offline: "Mode hors-ligne — données en cache, synchro auto dès le retour de la 4G.",
    waiting: (n: number) => `${n} action${n > 1 ? "s" : ""} en attente du réseau`,
    fresh: "Nouvelle alerte reçue.",
    failed: "Une action enregistrée a été refusée :",
    discard: "Ignorer",
    sendNow: "Envoyer",
  },
  en: {
    home: "Home",
    tabs: { urgent: "Urgent", centres: "Centres", post: "Post", drives: "Drives", me: "Account" },
    main: "Main navigation",
    offline: "Offline mode — cached data active, actions will auto-sync when online.",
    waiting: (n: number) => `${n} action${n > 1 ? "s" : ""} waiting for network`,
    fresh: "New alert received.",
    failed: "A saved action was refused:",
    discard: "Dismiss",
    sendNow: "Send now",
  },
};

/** Announces fresh alerts while the app stays open. The bell button left the header;
 *  the inbox is reached from Mon compte, its settings from Paramètres. */
function useUnread(start: number, signedIn: boolean) {
  const { locale, say } = useApp();
  const [unread, setUnread] = useState(start);
  const seen = useRef(start);
  const check = useCallback(async () => {
    if (!signedIn) return;
    try {
      const r = await api<{ unread: number }>("/api/alerts?count=1");
      if (r.unread > seen.current) say(copy[locale].fresh, "info");
      seen.current = r.unread;
      setUnread(r.unread);
    } catch {
      // Offline. The next check will catch up.
    }
  }, [signedIn, locale, say]);
  usePoll(check, 25_000);
  return unread;
}

export function Header() {
  const { locale, viewer } = useApp();
  const t = copy[locale];
  // Still polled so new alerts are announced; the button itself lives on Mon compte.
  useUnread(viewer?.unread ?? 0, Boolean(viewer));
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setHidden(false);
  }

  // The bar shows only the logo and the site name. It hides while scrolling
  // down and comes back as soon as the reader scrolls up (or to the top).
  // Language, theme and notification controls live in Paramètres.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 140 && y > lastY + 4) setHidden(true);
      else if (y < lastY - 4 || y <= 140) setHidden(false);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 border-b border-line bg-white transition-transform duration-300 ${
        hidden ? "pointer-events-none -translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="wrap flex h-16 items-center lg:h-[4.75rem]">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 rounded-lg" aria-label={`${common[locale].brand}, ${t.home}`}>
          <Logo className="h-9 w-[27px] sm:h-10 sm:w-[30px] lg:h-11 lg:w-[33px]" />
          <span className="num whitespace-nowrap text-xl font-bold lg:text-[1.4rem]" dir={locale === "ar" ? "rtl" : "ltr"}>
            {locale === "ar" ? "حياة" : "Hayat"}
            <span className="text-teal">DZ</span>
          </span>
        </Link>
      </div>
    </header>
  );
}

export function TabBar() {
  const { locale } = useApp();
  const t = copy[locale].tabs;
  const path = usePathname().replace(/^\/(ar|fr|en)/, "");
  const tabs = [
    { href: "/urgent", label: t.urgent, Icon: Droplets },
    { href: "/centres", label: t.centres, Icon: Hospital },
    { href: "/urgent/new", label: t.post, Icon: Plus, main: true },
    { href: "/drives", label: t.drives, Icon: CalendarHeart },
    { href: "/me", label: t.me, Icon: UserRound },
  ];
  return (
    <nav
      aria-label={copy[locale].main}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] xl:hidden dark:bg-[rgba(17,24,39,0.96)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map(({ href, label, Icon, main }) => {
          const on = main ? path === href : path.startsWith(href) && !(href === "/urgent" && path === "/urgent/new");
          return (
            <li key={href}>
              <Link
                href={`/${locale}${href}`}
                aria-current={on ? "page" : undefined}
                className="flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-ink-2 aria-[current=page]:text-crimson"
              >
                <span
                  className={main ? "grid h-8 w-12 place-items-center rounded-xl bg-crimson text-white" : "grid h-8 place-items-center"}
                >
                  <Icon className="size-[22px]" aria-hidden="true" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Tells people what is saved, what is waiting and what was refused. Hidden when all is well. */
export function SyncBar() {
  const { locale, say } = useApp();
  const t = copy[locale];
  const online = useOnline();
  const queue = useQueue();
  const waiting = queue.filter((q) => !q.error || q.error === "unauthorized");
  const refused = queue.find((q) => q.error && q.error !== "unauthorized");
  if (online && !queue.length) return null;
  return (
    <div role="status" className="bg-honey-soft text-honey-ink">
      <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-[15px] font-medium">
        <CloudOff className="size-5 shrink-0" aria-hidden="true" />
        {!online && <span>{t.offline}</span>}
        {waiting.length > 0 && <span>{t.waiting(waiting.length)}</span>}
        {online && waiting.length > 0 && (
          <button type="button" className="font-bold underline underline-offset-4" onClick={() => void flushQueue()}>
            {t.sendNow}
          </button>
        )}
        {refused && (
          <span>
            {t.failed} {errorText(locale, refused.error!)}{" "}
            <button
              type="button"
              className="font-bold underline underline-offset-4"
              onClick={() =>
                void localDb()
                  ?.queue.delete(refused.seq!)
                  .catch(() => say(errorText(locale, "server"), "bad"))
              }
            >
              {t.discard}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
