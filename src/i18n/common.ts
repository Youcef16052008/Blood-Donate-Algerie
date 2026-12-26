import { showType } from "@/lib/blood";
import { arPlural, frPlural, type Locale } from "@/lib/locale";
import type { AlertPayload } from "@/db/schema";

/** Shared vocabulary. Copy that belongs to one screen lives next to that screen. */
const ar = {
  brand: "حياة DZ",
  component: { whole_blood: "دم كامل", platelets: "صفائح دموية", plasma: "بلازما" },
  stock: { critical: "حرج", low: "منخفض", stable: "مستقر" },
  facility: { cts: "مركز نقل الدم", chu: "مستشفى جامعي", eph: "مستشفى عمومي", ehs: "مؤسسة متخصصة", clinic: "عيادة" },
  orgType: {
    hospital_cts: "مستشفى أو مركز نقل دم",
    association: "جمعية",
    youth_club: "نادٍ شبابي أو جامعي",
    red_crescent: "لجنة محلية للهلال الأحمر",
    mosque: "مسجد",
  },
  role: { citizen: "متبرّع", org_admin: "مشرف نادٍ أو جمعية", hospital_admin: "منسّق مستشفى", super_admin: "إدارة المنصة" },
  caseStatus: { open: "مفتوحة", fulfilled: "اكتملت", expired: "انتهت مدتها", cancelled: "أُغلقت" },
  pledge: { on_the_way: "في الطريق", arrived: "وصل إلى المركز", completed: "تبرّع", cancelled: "ألغى" },
  verified: "موثّقة",
  community: "من المجتمع",
  bags: (n: number) => arPlural(n, "كيس واحد", "كيسان", "أكياس", "كيسًا"),
  donors: (n: number) => (n === 0 ? "لا متبرّعين" : arPlural(n, "متبرّع واحد", "متبرّعان", "متبرّعين", "متبرّعًا")),
  cases: (n: number) => (n === 0 ? "لا حالات" : arPlural(n, "حالة واحدة", "حالتان", "حالات", "حالة")),
  km: (n: number) => `${n} كم`,
  save: "حفظ",
  cancel: "إلغاء",
  close: "إغلاق",
  back: "رجوع",
  retry: "أعد المحاولة",
  signIn: "دخول",
  allWilayas: "كل الولايات",
  wilaya: "الولاية",
  chooseWilaya: "اختر الولاية",
  bloodType: "زمرة الدم",
  queued: "محفوظ على هاتفك. سيُرسل فور عودة الشبكة.",
  errors: {
    network: "لا يوجد اتصال. تحقق من الشبكة ثم أعد المحاولة.",
    unauthorized: "سجّل الدخول للمتابعة.",
    forbidden: "حسابك لا يملك صلاحية هذا الإجراء.",
    not_found: "لم نجد ما تبحث عنه. ربما أُغلق أو حُذف.",
    invalid: "بعض الحقول ناقصة أو غير صحيحة.",
    phone_invalid: "أدخل رقم هاتف جزائري يبدأ بـ 05 أو 06 أو 07.",
    otp_wrong: "الرمز غير صحيح. تحقق منه وأعد المحاولة.",
    otp_expired: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.",
    otp_rate: "طلبت رموزًا كثيرة. انتظر عشر دقائق ثم أعد المحاولة.",
    sms_failed: "تعذّر إرسال الرسالة القصيرة. أعد المحاولة بعد قليل.",
    sms_unavailable: "خدمة الرسائل القصيرة غير مفعّلة حاليًا. استعمل الدخول بحساب Google.",
    cooldown: "تبرّعت مؤخرًا. جسمك يحتاج وقتًا قبل التبرّع القادم.",
    case_closed: "أُغلقت هذه الحالة أو اكتملت.",
    case_full: "اكتملت كل الأكياس المطلوبة. لا يمكن تأكيد تبرّع إضافي.",
    conflict: "اكتملت الحالة أو انتهت أثناء عدم الاتصال، فلم يُرسل الإجراء المحفوظ.",
    own_case: "لا يمكنك التبرّع لطلب نشرته بنفسك.",
    pledged_elsewhere: "أنت في الطريق إلى حالة أخرى. ألغها أولًا إن غيّرت رأيك.",
    profile_missing: "أكمل ملفك أولًا.",
    incompatible: "زمرتك لا تتوافق مع هذه الحالة.",
    too_many_cases: "وصلت إلى الحد: ثلاثة طلبات في 24 ساعة.",
    file_type: "الملف يجب أن يكون صورة أو PDF.",
    file_size: "الملف أكبر من 5 ميغابايت.",
    already_applied: "لديك طلب انضمام قيد المراجعة.",
    drive_closed: "انتهت هذه الحملة.",
    ticket_unknown: "هذا الرمز لا يخص هذه الحملة.",
    drive_dates: "يجب أن تنتهي الحملة بعد بدايتها.",
    demo_locked: "هذا حساب تجريبي مشترك، لا يمكن حذفه. جرّب الحذف بحساب تنشئه برقم هاتف.",
    server: "حدث خلل عندنا. أعد المحاولة بعد قليل.",
  } as Record<string, string>,
};

type Common = typeof ar;

const fr: Common = {
  brand: "HayatDZ",
  component: { whole_blood: "Sang total", platelets: "Plaquettes", plasma: "Plasma" },
  stock: { critical: "Critique", low: "Faible", stable: "Stable" },
  facility: { cts: "CTS", chu: "CHU", eph: "Hôpital public", ehs: "Établissement spécialisé", clinic: "Clinique" },
  orgType: {
    hospital_cts: "Hôpital ou CTS",
    association: "Association",
    youth_club: "Club de jeunes ou universitaire",
    red_crescent: "Comité local du Croissant-Rouge",
    mosque: "Mosquée",
  },
  role: { citizen: "Donneur", org_admin: "Responsable de club", hospital_admin: "Coordinateur hospitalier", super_admin: "Équipe HayatDZ" },
  caseStatus: { open: "Ouverte", fulfilled: "Couverte", expired: "Expirée", cancelled: "Clôturée" },
  pledge: { on_the_way: "En route", arrived: "Arrivé au centre", completed: "A donné", cancelled: "Annulé" },
  verified: "Vérifiée",
  community: "Communauté",
  bags: (n) => frPlural(n, "poche", "poches"),
  donors: (n) => (n === 0 ? "Aucun donneur" : frPlural(n, "donneur", "donneurs")),
  cases: (n) => (n === 0 ? "Aucun cas" : `${n} cas`),
  km: (n) => `${n} km`,
  save: "Enregistrer",
  cancel: "Annuler",
  close: "Fermer",
  back: "Retour",
  retry: "Réessayer",
  signIn: "Connexion",
  allWilayas: "Toutes les wilayas",
  wilaya: "Wilaya",
  chooseWilaya: "Choisissez la wilaya",
  bloodType: "Groupe sanguin",
  queued: "Enregistré sur votre téléphone. Envoi dès le retour du réseau.",
  errors: {
    network: "Pas de connexion. Vérifiez le réseau puis réessayez.",
    unauthorized: "Connectez-vous pour continuer.",
    forbidden: "Votre compte n'a pas accès à cette action.",
    not_found: "Introuvable. Le cas a peut-être été clôturé.",
    invalid: "Certains champs sont vides ou incorrects.",
    phone_invalid: "Entrez un numéro algérien commençant par 05, 06 ou 07.",
    otp_wrong: "Code incorrect. Vérifiez-le et réessayez.",
    otp_expired: "Ce code a expiré. Demandez-en un nouveau.",
    otp_rate: "Trop de codes demandés. Réessayez dans dix minutes.",
    sms_failed: "Le SMS n'est pas parti. Réessayez dans un instant.",
    sms_unavailable: "Le service SMS n'est pas activé pour le moment. Utilisez la connexion Google.",
    cooldown: "Vous avez donné récemment. Votre corps a besoin de temps avant le prochain don.",
    case_closed: "Ce cas est clôturé ou déjà couvert.",
    case_full: "Toutes les poches demandées sont couvertes. Impossible de confirmer un don supplémentaire.",
    conflict: "Le cas était déjà couvert ou clos hors ligne : l'action en attente n'a pas été envoyée.",
    own_case: "Vous ne pouvez pas répondre à votre propre demande.",
    pledged_elsewhere: "Vous êtes déjà en route vers un autre cas. Annulez-le d'abord si vous changez d'avis.",
    profile_missing: "Complétez d'abord votre profil.",
    incompatible: "Votre groupe n'est pas compatible avec ce cas.",
    too_many_cases: "Limite atteinte : trois demandes par 24 heures.",
    file_type: "Le fichier doit être une image ou un PDF.",
    file_size: "Le fichier dépasse 5 Mo.",
    already_applied: "Vous avez déjà une demande en cours d'examen.",
    drive_closed: "Cette collecte est terminée.",
    ticket_unknown: "Ce code n'appartient pas à cette collecte.",
    drive_dates: "La collecte doit se terminer après son début.",
    demo_locked: "Compte de démonstration partagé, il ne peut pas être supprimé. Essayez avec un compte créé par numéro.",
    server: "Un problème est survenu de notre côté. Réessayez dans un instant.",
  },
};

const en: Common = {
  brand: "HayatDZ",
  component: { whole_blood: "Whole blood", platelets: "Platelets", plasma: "Plasma" },
  stock: { critical: "Critical", low: "Low", stable: "Stable" },
  facility: { cts: "CTS", chu: "University hospital", eph: "Public hospital", ehs: "Specialized facility", clinic: "Clinic" },
  orgType: {
    hospital_cts: "Hospital or blood centre",
    association: "Association",
    youth_club: "Youth or university club",
    red_crescent: "Local Red Crescent committee",
    mosque: "Mosque",
  },
  role: { citizen: "Donor", org_admin: "Club manager", hospital_admin: "Hospital coordinator", super_admin: "HayatDZ team" },
  caseStatus: { open: "Open", fulfilled: "Covered", expired: "Expired", cancelled: "Closed" },
  pledge: { on_the_way: "On the way", arrived: "Arrived at the centre", completed: "Donated", cancelled: "Cancelled" },
  verified: "Verified",
  community: "Community",
  bags: (n) => frPlural(n, "bag", "bags"),
  donors: (n) => (n === 0 ? "No donors" : frPlural(n, "donor", "donors")),
  cases: (n) => (n === 0 ? "No cases" : frPlural(n, "case", "cases")),
  km: (n) => `${n} km`,
  save: "Save",
  cancel: "Cancel",
  close: "Close",
  back: "Back",
  retry: "Try again",
  signIn: "Sign in",
  allWilayas: "All wilayas",
  wilaya: "Wilaya",
  chooseWilaya: "Choose the wilaya",
  bloodType: "Blood type",
  queued: "Saved on your phone. Sent as soon as the network returns.",
  errors: {
    network: "No connection. Check the network, then try again.",
    unauthorized: "Sign in to continue.",
    forbidden: "Your account does not have access to this action.",
    not_found: "Not found. The case may have been closed.",
    invalid: "Some fields are empty or incorrect.",
    phone_invalid: "Enter an Algerian number starting with 05, 06 or 07.",
    otp_wrong: "Incorrect code. Check it and try again.",
    otp_expired: "This code has expired. Ask for a new one.",
    otp_rate: "Too many codes requested. Wait ten minutes, then try again.",
    sms_failed: "The SMS was not sent. Try again in a moment.",
    sms_unavailable: "The SMS service is not enabled right now. Use Google sign-in.",
    cooldown: "You donated recently. Your body needs time before the next donation.",
    case_closed: "This case is closed or already covered.",
    case_full: "All requested bags are covered. No additional donation can be confirmed.",
    conflict: "The case was already covered or closed while offline: the saved action was not sent.",
    own_case: "You cannot respond to your own request.",
    pledged_elsewhere: "You are already on your way to another case. Cancel it first if you change your mind.",
    profile_missing: "Complete your profile first.",
    incompatible: "Your blood type is not compatible with this case.",
    too_many_cases: "Limit reached: three requests per 24 hours.",
    file_type: "The file must be an image or a PDF.",
    file_size: "The file exceeds 5 MB.",
    already_applied: "You already have an application under review.",
    drive_closed: "This drive has ended.",
    ticket_unknown: "This code does not belong to this drive.",
    drive_dates: "The drive must end after it starts.",
    demo_locked: "Shared demo account, it cannot be deleted. Try with an account created by phone number.",
    server: "Something went wrong on our side. Try again in a moment.",
  },
};
export const common: Record<Locale, Common> = { ar, fr, en };

export const errorText = (locale: Locale, code: string) => common[locale].errors[code] ?? common[locale].errors.server;

/** One wording for the inbox and for the push notification. */
export function alertText(locale: Locale, kind: string, p: AlertPayload): { title: string; body: string } {
  const isAr = locale === "ar";
  const isEn = locale === "en";
  const type = p.bloodType ? showType(p.bloodType) : "";
  const place = isAr ? (p.placeAr ?? "") : (p.placeFr ?? p.placeAr ?? "");
  const org = isAr ? (p.orgAr ?? "") : (p.orgFr ?? p.orgAr ?? "");
  const km = p.km ?? 0;
  switch (kind) {
    case "case_match":
      return isAr
        ? { title: `مطلوب ${type} على بعد ${km} كم`, body: `${place}. زمرتك متوافقة. هل يمكنك الذهاب؟` }
        : isEn
          ? { title: `${type} needed ${km} km away`, body: `${place}. Your blood type matches. Can you go?` }
          : { title: `${type} demandé à ${km} km`, body: `${place}. Votre groupe est compatible. Pouvez-vous y aller ?` };
    case "pledge_new":
      return isAr
        ? { title: "متبرّع في الطريق إليكم", body: `${place}. تابع العدّاد من صفحة الطلب.` }
        : isEn
          ? { title: "A donor is on the way to you", body: `${place}. Follow the counter on the case page.` }
          : { title: "Un donneur est en route", body: `${place}. Suivez le compteur sur la page du cas.` };
    case "pledge_arrived":
      return isAr
        ? { title: "وصل متبرّع إلى المركز", body: `${place}. أكّد التبرّع بعد انتهائه.` }
        : isEn
          ? { title: "A donor has arrived at the centre", body: `${place}. Confirm the donation once it is done.` }
          : { title: "Un donneur est arrivé au centre", body: `${place}. Confirmez le don une fois terminé.` };
    case "donation_confirmed":
      return isAr
        ? { title: "تأكّد تبرّعك. شكرًا لك", body: "أوقفنا تنبيهاتك إلى أن يصبح جسمك جاهزًا من جديد." }
        : isEn
          ? { title: "Your donation is confirmed. Thank you", body: "Your alerts are paused until your body is ready again." }
          : { title: "Votre don est confirmé. Merci", body: "Vos alertes sont en pause jusqu'à votre prochain don possible." };
    case "message":
      return isAr
        ? { title: "رسالة جديدة", body: p.textAr ?? "" }
        : isEn
          ? { title: "New message", body: p.textFr ?? "" }
          : { title: "Nouveau message", body: p.textFr ?? "" };
    case "case_to_verify":
      return isAr
        ? { title: `حالة جديدة تنتظر توثيقكم: ${type}`, body: `${place}. اطّلعوا على الوصفة ووثّقوها ليتّسع النداء.` }
        : isEn
          ? {
              title: `A case is waiting for your verification: ${type}`,
              body: `${place}. Read the blood slip and verify it to widen the appeal.`,
            }
          : {
              title: `Un cas attend votre vérification : ${type}`,
              body: `${place}. Lisez le bon de sang et validez-le pour élargir l'appel.`,
            };
    case "case_verified":
      return isAr
        ? { title: "وُثّق طلبك", body: `بواسطة ${org}. يتّسع نطاق التنبيه الآن تلقائيًا.` }
        : isEn
          ? { title: "Your request is verified", body: `By ${org}. The alert radius now widens automatically.` }
          : { title: "Votre demande est vérifiée", body: `Par ${org}. Le rayon d'alerte s'élargit maintenant automatiquement.` };
    case "case_rejected":
      return isAr
        ? { title: "لم يُوثّق طلبك", body: "أضف صورة أوضح لوصفة الدم من صفحة الطلب." }
        : isEn
          ? { title: "Request not verified", body: "Add a clearer photo of the blood slip from the case page." }
          : { title: "Demande non vérifiée", body: "Ajoutez une photo plus nette du bon de sang depuis la page du cas." };
    case "case_fulfilled":
      return isAr
        ? { title: "اكتملت كل الأكياس", body: `${place}. شكرًا لكل من تحرّك.` }
        : isEn
          ? { title: "All bags are covered", body: `${place}. Thank you to everyone who came forward.` }
          : { title: "Toutes les poches sont couvertes", body: `${place}. Merci à tous ceux qui se sont déplacés.` };
    case "donor_released":
      return isAr
        ? { title: "لا داعي للتنقّل، شكرًا لك", body: `${place}: لم تعد هناك حاجة إلى كيس إضافي. حالات أخرى تنتظر زمرتك.` }
        : isEn
          ? {
              title: "No need to travel, thank you",
              body: `${place}: no more bags are needed. Other cases are waiting for your blood type.`,
            }
          : {
              title: "Plus besoin de vous déplacer, merci",
              body: `${place} : plus aucune poche ne manque. D'autres cas attendent votre groupe.`,
            };
    case "case_expiring":
      return isAr
        ? { title: "طلبك ينتهي قريبًا", body: "هل ما زلتم بحاجة إلى دم؟ جدّده بلمسة واحدة." }
        : isEn
          ? { title: "Your request expires soon", body: "Do you still need blood? Renew it in one tap." }
          : { title: "Votre demande expire bientôt", body: "Toujours besoin de sang ? Renouvelez-la d'un geste." };
    case "org_approved":
      return isAr
        ? { title: "قُبل انضمام مؤسستك", body: `${org}. مكتب العمل جاهز لك.` }
        : isEn
          ? { title: "Your organization is verified", body: `${org}. Your workspace is ready.` }
          : { title: "Votre organisation est vérifiée", body: `${org}. Votre espace de travail est prêt.` };
    case "org_rejected":
      return isAr
        ? { title: "لم يُقبل طلب الانضمام", body: `${org}. أعد الإرسال بوثيقة أوضح.` }
        : isEn
          ? { title: "Application refused", body: `${org}. Please resubmit a clearer document.` }
          : { title: "Demande d'adhésion refusée", body: `${org}. Renvoyez un document plus lisible.` };
    default:
      return isAr
        ? { title: "نداء وطني", body: p.textAr ?? "" }
        : isEn
          ? { title: "National appeal", body: p.textFr ?? "" }
          : { title: "Appel national", body: p.textFr ?? "" };
  }
}
