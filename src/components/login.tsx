"use client";

import { Building2, HeartHandshake, Hospital, Shield, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { common } from "@/i18n/common";
import { pick } from "@/lib/locale";
import { api, codeOf, RequestError } from "@/lib/offline";
import { normalizePhone } from "@/lib/phone";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";
import { Field, Spinner, WilayaSelect } from "./ui";

const copy = {
  ar: {
    signIn: "تسجيل الدخول",
    create: "إنشاء حساب",
    phone: "رقم هاتفك",
    phoneHint: "05 أو 06 أو 07. لا يظهر رقمك لأي عائلة أو متبرّع.",
    dob: "تاريخ ميلادك",
    dobHint: "هو مفتاح دخولك مع رقم هاتفك. لا أحد يراه، ولا نستعمله إلا للتحقق منك.",
    enter: "دخول",
    firstName: "الاسم الأول",
    lastName: "اسم العائلة",
    livingNow: "أين تعيش الآن؟",
    commune: "البلدية",
    anyCommune: "اختر البلدية (اختياري)",
    consent:
      "أوافق على حفظ معلوماتي (زمرة دمي ومواعيد تبرّعي) لاستعمالها في التنبيهات فقط. يمكنني تنزيل بياناتي أو حذفها في أي وقت، وفق القانون 18-07.",
    makeAccount: "إنشاء حسابي والدخول",
    newHere: "جديد هنا؟ أنشئ حسابك",
    haveAccount: "عندي حساب بالفعل",
    noAccountYet: "لا يوجد حساب بهذا الرقم بعد. أكمل إنشاء حسابك:",
    accountExists: "هذا الرقم لديه حساب بالفعل. سجّل الدخول بتاريخ ميلادك:",
    google: "المتابعة بحساب Google",
    googleFailed: "تعذّر الدخول بحساب Google. أعد المحاولة أو استعمل رقم هاتفك وتاريخ ميلادك.",
    demoTitle: "حسابات جاهزة للتجربة",
    demoBody: "ادخل بلمسة واحدة لترى المنصة كما يراها كل دور.",
    personas: {
      donor: ["متبرّع في وهران", "O+، متاح، ولديه تنبيهات وتذكرة حملة"],
      family: ["عائلة نشرت طلبًا", "متبرّع في الطريق ورسائل، والطلب ينتظر التوثيق"],
      hospital: ["منسّق مركز نقل الدم", "يوثّق الحالات، ويؤكد التبرّعات، ويحدّث المخزون"],
      club: ["مشرفة نادٍ جامعي", "توثّق حالات ولايتها، وتنشر الحملات، وتمسح التذاكر"],
      admin: ["إدارة المنصة", "تقبل الفرق، وتراجع البلاغات، وتطلق النداءات"],
    },
  },
  fr: {
    signIn: "Se connecter",
    create: "Créer un compte",
    phone: "Votre numéro",
    phoneHint: "05, 06 ou 07. Ni les familles ni les donneurs ne voient votre numéro.",
    dob: "Votre date de naissance",
    dobHint: "Avec votre numéro, c'est votre clé de connexion. Personne ne la voit, elle sert uniquement à vous reconnaître.",
    enter: "Se connecter",
    firstName: "Prénom",
    lastName: "Nom",
    livingNow: "Où habitez-vous maintenant ?",
    commune: "Commune",
    anyCommune: "Choisissez la commune (optionnel)",
    consent:
      "J'accepte que mes informations (groupe sanguin, dates de don) soient conservées uniquement pour les alertes. Je peux télécharger ou supprimer mes données à tout moment, conformément à la loi 18-07.",
    makeAccount: "Créer mon compte et entrer",
    newHere: "Nouveau ici ? Créez votre compte",
    haveAccount: "J'ai déjà un compte",
    noAccountYet: "Aucun compte pour ce numéro. Terminez de créer le vôtre :",
    accountExists: "Ce numéro a déjà un compte. Connectez-vous avec votre date de naissance :",
    google: "Continuer avec Google",
    googleFailed: "La connexion Google n'a pas abouti. Réessayez ou utilisez votre numéro et votre date de naissance.",
    demoTitle: "Comptes prêts à essayer",
    demoBody: "Entrez d'un geste et voyez la plateforme comme chaque rôle la voit.",
    personas: {
      donor: ["Donneur à Oran", "O+, disponible, avec des alertes et un billet de collecte"],
      family: ["Famille qui a publié une demande", "Un donneur en route, des messages, un cas à vérifier"],
      hospital: ["Coordinateur du CTS", "Vérifie les cas, confirme les dons, met à jour le stock"],
      club: ["Responsable d'un club universitaire", "Vérifie les cas de sa wilaya, publie des collectes, scanne les billets"],
      admin: ["Équipe HayatDZ", "Valide les équipes, traite les signalements, lance les appels"],
    },
  },
  en: {
    signIn: "Sign in",
    create: "Create account",
    phone: "Your phone number",
    phoneHint: "05, 06 or 07. Neither families nor donors ever see your number.",
    dob: "Your date of birth",
    dobHint: "With your number, it is your sign-in key. Nobody sees it; we only use it to recognize you.",
    enter: "Sign in",
    firstName: "First name",
    lastName: "Last name",
    livingNow: "Where do you live now?",
    commune: "Commune",
    anyCommune: "Choose your commune (optional)",
    consent:
      "I agree to my information (blood type, donation dates) being kept only for alerts. I can download or delete my data at any time, under Law 18-07.",
    makeAccount: "Create my account and enter",
    newHere: "New here? Create your account",
    haveAccount: "I already have an account",
    noAccountYet: "No account with this number yet. Finish creating yours:",
    accountExists: "This number already has an account. Sign in with your date of birth:",
    google: "Continue with Google",
    googleFailed: "Google sign-in didn't work. Try again or use your phone number and date of birth.",
    demoTitle: "Ready-to-try accounts",
    demoBody: "Sign in with one tap and see the platform as each role sees it.",
    personas: {
      donor: ["Donor in Oran", "O+, available, with alerts and a drive ticket"],
      family: ["Family who posted a request", "A donor on the way, messages, and a case waiting for verification"],
      hospital: ["CTS coordinator", "Verifies cases, confirms donations, updates stock"],
      club: ["University club manager", "Verifies local cases, publishes drives, scans tickets"],
      admin: ["HayatDZ team", "Approves teams, handles reports, launches alerts"],
    },
  },
};
const ICONS = { donor: HeartHandshake, family: Users, hospital: Hospital, club: Building2, admin: Shield };
type Persona = keyof typeof ICONS;

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function Login({
  next,
  demo,
  google,
  failed,
  wilayas,
}: {
  next: string | null;
  demo: boolean;
  google: boolean;
  failed: boolean;
  wilayas: WilayaView[];
}) {
  const { locale, fail } = useApp();
  const t = copy[locale];
  const [mode, setMode] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [wilayaId, setWilayaId] = useState<number | null>(null);
  const [communeId, setCommuneId] = useState<number | null>(null);
  const [communes, setCommunes] = useState<{ id: number; ar: string; fr: string }[]>([]);
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  // A full navigation, so every cached page is rebuilt for the new account.
  const enter = (path: string) => {
    navigator.serviceWorker?.controller?.postMessage({ type: "forget" });
    window.location.assign(path);
  };

  useEffect(() => {
    if (!wilayaId) return;
    let live = true;
    api<{ communes: { id: number; ar: string; fr: string }[] }>(`/api/communes?wilaya=${wilayaId}`)
      .then((r) => live && setCommunes(r.communes))
      .catch(() => live && setCommunes([]));
    return () => {
      live = false;
    };
  }, [wilayaId]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!normalizePhone(phone)) return fail(new RequestError("phone_invalid", 400));
    setBusy("login");
    setNotice("");
    try {
      const r = await api<{ onboarded: boolean }>("/api/auth/login", { body: { phone, dateOfBirth } });
      enter(r.onboarded ? (next ?? `/${locale}/me`) : `/${locale}/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    } catch (error) {
      if (codeOf(error) === "no_account") {
        setMode("register");
        setNotice(t.noAccountYet);
      } else {
        fail(error);
      }
      setBusy(null);
    }
  }

  async function register(e: React.FormEvent) {
    e.preventDefault();
    setBusy("register");
    setNotice("");
    try {
      await api("/api/auth/register", {
        body: { phone, firstName, lastName, dateOfBirth, wilayaId, communeId, consent: consent || undefined },
      });
      enter(next ?? `/${locale}/me`);
    } catch (error) {
      if (codeOf(error) === "phone_taken") {
        setMode("login");
        setNotice(t.accountExists);
      } else {
        fail(error);
      }
      setBusy(null);
    }
  }

  async function asPersona(persona: Persona) {
    setBusy(persona);
    try {
      await api("/api/auth/demo", { body: { persona } });
      const home = { donor: "/urgent", family: "/me", hospital: "/desk", club: "/desk", admin: "/admin" }[persona];
      enter(next ?? `/${locale}${home}`);
    } catch (e) {
      fail(e);
      setBusy(null);
    }
  }

  const phoneField = (
    <Field label={t.phone} hint={t.phoneHint}>
      {(id) => (
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          autoFocus
          required
          className="control num !min-h-14 text-xl rtl:text-end"
          placeholder="0550 12 34 56"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      )}
    </Field>
  );

  const dobField = (
    <Field label={t.dob} hint={mode === "login" ? t.dobHint : undefined}>
      {(id) => (
        <input
          id={id}
          type="date"
          autoComplete="bday"
          required
          className="control num !min-h-14 text-xl"
          value={dateOfBirth}
          onChange={(e) => setDateOfBirth(e.target.value)}
        />
      )}
    </Field>
  );

  return (
    <div className="grid gap-x-20 gap-y-14 lg:grid-cols-2">
      <form className="grid max-w-md content-start gap-5" onSubmit={(e) => void (mode === "login" ? signIn(e) : register(e))}>
        {google && (
          <a
            href={`/api/auth/google?l=${locale}${next ? `&next=${encodeURIComponent(next)}` : ""}`}
            target="_top"
            className="btn btn-line btn-lg"
          >
            <GoogleMark />
            {t.google}
          </a>
        )}
        {failed && <p className="font-medium text-crimson-deep">{t.googleFailed}</p>}
        {notice && <p className="rounded-2xl bg-mint px-5 py-4 text-sm text-ink-2">{notice}</p>}

        <div className="flex gap-2" role="tablist" aria-label={t.signIn}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`btn ${mode === "login" ? "btn-primary" : "btn-line"} flex-1`}
            onClick={() => {
              setMode("login");
              setNotice("");
            }}
          >
            {t.signIn}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`btn ${mode === "register" ? "btn-primary" : "btn-line"} flex-1`}
            onClick={() => {
              setMode("register");
              setNotice("");
            }}
          >
            {t.create}
          </button>
        </div>

        {mode === "login" ? (
          <>
            {phoneField}
            {dobField}
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy !== null}>
              {busy === "login" && <Spinner />}
              {t.enter}
            </button>
            <button
              type="button"
              className="link justify-self-start py-1"
              onClick={() => {
                setMode("register");
                setNotice("");
              }}
            >
              {t.newHere}
            </button>
          </>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t.firstName}>
                {(id) => (
                  <input
                    id={id}
                    className="control !min-h-14 text-lg"
                    required
                    minLength={1}
                    maxLength={40}
                    autoComplete="given-name"
                    autoFocus
                    dir="auto"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                )}
              </Field>
              <Field label={t.lastName}>
                {(id) => (
                  <input
                    id={id}
                    className="control !min-h-14 text-lg"
                    required
                    minLength={1}
                    maxLength={40}
                    autoComplete="family-name"
                    dir="auto"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                )}
              </Field>
            </div>
            {dobField}
            <p className="-mb-3 font-semibold">{t.livingNow}</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={common[locale].wilaya}>
                {(id) => (
                  <WilayaSelect
                    id={id}
                    wilayas={wilayas}
                    all={common[locale].chooseWilaya}
                    required
                    value={wilayaId ?? ""}
                    onChange={(e) => {
                      setWilayaId(Number(e.target.value) || null);
                      setCommuneId(null);
                    }}
                  />
                )}
              </Field>
              <Field label={t.commune}>
                {(id) => (
                  <select
                    id={id}
                    className="control"
                    value={communeId ?? ""}
                    disabled={!communes.length}
                    onChange={(e) => setCommuneId(Number(e.target.value) || null)}
                  >
                    <option value="">{t.anyCommune}</option>
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {pick(locale, c.ar, c.fr)}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            {phoneField}
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mint p-5">
              <input
                type="checkbox"
                required
                className="mt-1.5 size-5 shrink-0 accent-teal"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>{t.consent}</span>
            </label>
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy !== null}>
              {busy === "register" && <Spinner />}
              {t.makeAccount}
            </button>
            <button
              type="button"
              className="link justify-self-start py-1"
              onClick={() => {
                setMode("login");
                setNotice("");
              }}
            >
              {t.haveAccount}
            </button>
          </>
        )}
      </form>

      {demo && (
        <section className="rounded-3xl bg-mint p-5 sm:p-8">
          <h2 className="text-xl">{t.demoTitle}</h2>
          <p className="mt-1 text-ink-2">{t.demoBody}</p>
          <ul className="mt-5 grid gap-2">
            {(Object.keys(ICONS) as Persona[]).map((p) => {
              const Icon = ICONS[p];
              return (
                <li key={p}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-4 rounded-2xl bg-white px-4 py-3 text-start transition-colors hover:bg-mint-2 disabled:opacity-60"
                    disabled={busy !== null}
                    onClick={() => void asPersona(p)}
                  >
                    {busy === p ? (
                      <Spinner className="size-6 shrink-0 text-teal" />
                    ) : (
                      <Icon className="size-6 shrink-0 text-teal" aria-hidden="true" />
                    )}
                    <span>
                      <span className="block font-semibold">{t.personas[p][0]}</span>
                      <span className="block text-sm text-ink-2">{t.personas[p][1]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
