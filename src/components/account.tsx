"use client";

import { Bell, Pencil, Settings } from "lucide-react";
import Link from "next/link";
import { common } from "@/i18n/common";
import { COOLDOWN_DAYS, patientsFor, showType } from "@/lib/blood";
import { daysUntil, fmtDate } from "@/lib/time";
import type { CaseView, DriveView, Viewer } from "@/lib/types";
import { Bag, TypeMark } from "./bag";
import { CaseRow } from "./case-row";
import { DriveCard } from "./drive-card";
import { useApp } from "./providers";

const copy = {
  ar: {
    noType: "لم تحدّد زمرة دمك",
    edit: "عدّل حسابي",
    settings: "الإعدادات",
    alerts: "التنبيهات",
    ready: "أنت جاهز للتبرّع",
    readyBody: "دمك يناسب مرضى زمرهم:",
    rest: (n: number) => `ترتاح ${n} يومًا بعد`,
    restBody: (d: string) => `أوقفنا التنبيهات العاجلة. يمكنك التبرّع من جديد يوم ${d}.`,
    onWay: "حالة أنت في الطريق إليها",
    cases: "طلباتي",
    drives: "تذاكري",
    desk: "مكتب العمل",
    admin: "الإدارة",
  },
  fr: {
    noType: "Groupe sanguin non renseigné",
    edit: "Modifier mon compte",
    settings: "Paramètres",
    alerts: "Alertes",
    ready: "Vous pouvez donner",
    readyBody: "Votre sang convient aux patients :",
    rest: (n: number) => `Encore ${n} jours de repos`,
    restBody: (d: string) => `Les alertes urgentes sont en pause. Prochain don possible le ${d}.`,
    onWay: "Vous êtes en route vers ce cas",
    cases: "Mes demandes",
    drives: "Mes billets",
    desk: "Espace équipe",
    admin: "Administration",
  },
  en: {
    noType: "Blood type not set",
    edit: "Edit my account",
    settings: "Settings",
    alerts: "Alerts",
    ready: "You can donate",
    readyBody: "Your blood matches patients:",
    rest: (n: number) => `${n} more days of rest`,
    restBody: (d: string) => `Urgent alerts are paused. Next donation possible on ${d}.`,
    onWay: "You are on your way to this case",
    cases: "My requests",
    drives: "My tickets",
    desk: "Team desk",
    admin: "Administration",
  },
};

/** The account page itself: who you are, where you are headed, your tickets.
 *  Alerts, notifications and data controls live on /settings instead. */
export function Account({ me, current, cases, drives }: { me: Viewer; current: CaseView | null; cases: CaseView[]; drives: DriveView[] }) {
  const { locale, now, viewer } = useApp();
  const t = copy[locale];
  const resting = me.nextEligibleAt && new Date(me.nextEligibleAt).getTime() > now ? me.nextEligibleAt : null;
  const days = resting ? daysUntil(resting, now) : 0;

  const heading = "mb-2 border-b-2 border-ink pb-2 text-xl";
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[23rem_minmax(0,1fr)]">
      <div className="grid content-start gap-8">
        <section className="relative rounded-3xl bg-rose p-6">
          <Link
            href={`/${locale}/settings`}
            aria-label={t.settings}
            title={t.settings}
            className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-2 text-sm font-semibold text-ink-2 shadow-sm transition-colors hover:bg-mint hover:text-ink"
          >
            <Settings className="size-5 shrink-0" aria-hidden="true" />
            <span className="max-sm:hidden">{t.settings}</span>
          </Link>
          <div className="flex items-center gap-5 pe-16 sm:pe-36">
            {me.bloodType ? <TypeMark type={me.bloodType} width={78} /> : <Bag fill={0} width={78} />}
            <div className="min-w-0">
              <h1 className="text-2xl" dir="auto">
                {me.fullName}
              </h1>
              <p className="text-ink-2">{me.bloodType ? common[locale].role[me.role] : t.noType}</p>
              <Link
                href={`/${locale}/welcome`}
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-crimson hover:text-crimson-deep"
              >
                <Pencil className="size-4" aria-hidden="true" />
                {t.edit}
              </Link>
            </div>
          </div>
          {me.bloodType && (
            <div className="mt-6 border-t border-rose-2 pt-5">
              {resting ? (
                <div className="flex gap-4">
                  <Bag fill={1 - Math.min(1, days / COOLDOWN_DAYS[me.sex ?? "M"])} width={40} />
                  <div>
                    <p className="font-display text-lg font-bold">{t.rest(days)}</p>
                    <p className="text-ink-2">{t.restBody(fmtDate(resting, locale, { weekday: true }))}</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-display text-lg font-bold text-teal">{t.ready}</p>
                  <p className="mt-1 text-ink-2">
                    {t.readyBody}{" "}
                    <bdi dir="ltr" className="num font-bold text-ink">
                      {patientsFor(me.bloodType).map(showType).join("  ")}
                    </bdi>
                  </p>
                </>
              )}
            </div>
          )}
        </section>
        <div className="grid gap-2.5">
          <Link href={`/${locale}/alerts`} className="btn btn-line relative">
            <Bell className="size-5" aria-hidden="true" />
            {t.alerts}
            {me.unread > 0 && (
              <span className="num absolute end-3 top-1/2 min-w-5 -translate-y-1/2 rounded-full bg-crimson px-1 text-center text-[11px] font-bold leading-5 text-white">
                {me.unread > 99 ? "99+" : me.unread}
              </span>
            )}
          </Link>
          {viewer?.hasDesk && (
            <>
              <Link href={`/${locale}/desk`} className="btn btn-teal">
                {t.desk}
              </Link>
              {me.role === "super_admin" && (
                <Link href={`/${locale}/admin`} className="btn btn-soft">
                  {t.admin}
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid content-start gap-12">
        {current && (
          <section>
            <h2 className={heading}>{t.onWay}</h2>
            <ul>
              <CaseRow c={current} />
            </ul>
          </section>
        )}
        {cases.length > 0 && (
          <section>
            <h2 className={heading}>{t.cases}</h2>
            <ul className="divide-y divide-line">
              {cases.map((c) => (
                <CaseRow key={c.id} c={c} />
              ))}
            </ul>
          </section>
        )}
        {drives.length > 0 && (
          <section>
            <h2 className={heading}>{t.drives}</h2>
            <ul className="divide-y divide-line">
              {drives.map((d) => (
                <DriveCard key={d.id} d={d} locale={locale} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
