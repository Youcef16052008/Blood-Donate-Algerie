/**
 * Rules that must never break, checked through the public API.
 *
 *   npm run build && npm run start
 *   BASE_URL=http://localhost:3000 node --test "tests/*.test.mjs"
 *
 * Needs demo mode and writes test rows: use a throwaway database.
 */
import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { before, test } from "node:test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PNG = Buffer.from("89504e470d0a1a0a0000", "hex");

class Person {
  cookie = "";

  async call(method, path, body, headers = {}) {
    const form = body instanceof FormData;
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: { ...(body && !form && { "Content-Type": "application/json" }), cookie: this.cookie, ...headers },
      body: body && (form ? body : JSON.stringify(body)),
    });
    const session = res.headers.getSetCookie().find((c) => c.startsWith("hz_session"));
    if (session) this.cookie = session.split(";")[0];
    const text = await res.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: res.status, data, headers: res.headers };
  }
  get = (path) => this.call("GET", path);
  post = (path, body = {}, headers) => this.call("POST", path, body, headers);
}

async function persona(name) {
  const p = new Person();
  assert.equal((await p.post("/api/auth/demo", { persona: name })).status, 200, "demo mode must be on");
  return p;
}

const DOB = "1995-03-04";

async function newDonor({ type = "O-", sex = "M", wilaya = 31 } = {}) {
  const p = new Person();
  const phone = `05${randomInt(10_000_000, 99_999_999)}`;
  const registered = await p.post("/api/auth/register", {
    phone,
    firstName: "متبرّع",
    lastName: "اختبار",
    dateOfBirth: DOB,
    wilayaId: wilaya,
    consent: true,
  });
  assert.equal(registered.status, 200, JSON.stringify(registered.data));
  const profile = { fullName: "متبرّع اختبار", bloodType: type, sex, wilayaId: wilaya, givesPlatelets: true, consent: true };
  assert.equal((await p.call("PUT", "/api/me", profile)).status, 200);
  return p;
}

const request = (over = {}) => ({
  idempotencyKey: randomUUID(),
  bloodType: "O-",
  component: "whole_blood",
  bagsNeeded: 3,
  wilayaId: 31,
  placeName: "مستشفى الاختبار",
  contactPhone: "0770112233",
  ...over,
});
const view = async (who, id) => (await who.get(`/api/cases/${id}`)).data;

const visitor = new Person();
let hospital, club, donor, admin, openCase;
before(async () => {
  [hospital, club, donor, admin] = await Promise.all(["hospital", "club", "donor", "admin"].map(persona));
  const { data } = await visitor.get("/api/cases?wilaya=31");
  openCase = data.cases.find((c) => c.orgId && c.verification === "verified");
});

test("the public feed never carries a phone number or a document", async () => {
  const { data } = await visitor.get("/api/cases");
  assert.ok(data.cases.length > 0);
  assert.doesNotMatch(JSON.stringify(data), /phone|slip|contact|\+213/i);
});

test("no account without explicit consent", async () => {
  const p = new Person();
  const phone = `06${randomInt(10_000_000, 99_999_999)}`;
  const refused = await p.post("/api/auth/register", {
    phone,
    firstName: "Test",
    lastName: "User",
    dateOfBirth: DOB,
    wilayaId: 31,
  });
  assert.equal(refused.status, 400);
  // Nothing was created: signing in reports there is no account yet.
  const login = await p.post("/api/auth/login", { phone, dateOfBirth: DOB });
  assert.equal(login.status, 404);
  assert.equal(login.data.error, "no_account");
});

test("passwordless sign-up, then sign-in with phone + date of birth", async () => {
  const p = new Person();
  const phone = `07${randomInt(10_000_000, 99_999_999)}`;
  const created = await p.post("/api/auth/register", {
    phone,
    firstName: "Amina",
    lastName: "Test",
    dateOfBirth: DOB,
    wilayaId: 31,
    consent: true,
  });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  assert.equal(created.data.onboarded, true);

  // The same number cannot register twice.
  const dupe = await new Person().post("/api/auth/register", {
    phone,
    firstName: "Other",
    lastName: "Person",
    dateOfBirth: DOB,
    wilayaId: 31,
    consent: true,
  });
  assert.equal(dupe.status, 409);
  assert.equal(dupe.data.error, "phone_taken");

  // A wrong date of birth is refused; the right one signs back in.
  const wrong = await new Person().post("/api/auth/login", { phone, dateOfBirth: "1995-03-05" });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.data.error, "dob_wrong");

  await p.post("/api/auth/logout");
  const back = await p.post("/api/auth/login", { phone, dateOfBirth: DOB });
  assert.equal(back.status, 200, JSON.stringify(back.data));
  assert.equal(back.data.onboarded, true);

  // An under-age date of birth is refused at registration.
  const young = await new Person().post("/api/auth/register", {
    phone: `05${randomInt(10_000_000, 99_999_999)}`,
    firstName: "Kid",
    lastName: "Test",
    dateOfBirth: "2020-01-01",
    wilayaId: 31,
    consent: true,
  });
  assert.equal(young.status, 400);
  assert.equal(young.data.error, "dob_invalid");
});

test("a request replayed from the offline queue creates one case", async () => {
  const family = await newDonor({ type: "A+", sex: "F" });
  const body = request();
  const replies = await Promise.all([1, 2, 3, 4].map(() => family.post("/api/cases", body)));
  assert.equal(new Set(replies.map((r) => r.data.case.id)).size, 1);
});

test("citizens post at most three requests a day", async () => {
  const family = await newDonor({ type: "A+" });
  for (let i = 0; i < 3; i++) assert.equal((await family.post("/api/cases", request())).status, 200);
  assert.equal((await family.post("/api/cases", request())).data.error, "too_many_cases");
});

test("simultaneous taps and confirmations keep the bag counter exact", async () => {
  const family = await newDonor({ type: "A+", sex: "F" });
  const { id } = (await family.post("/api/cases", request({ bagsNeeded: 12 }))).data.case;
  const donors = await Promise.all(Array.from({ length: 14 }, (_, i) => newDonor({ sex: i % 2 ? "F" : "M" })));

  // Everybody taps twice.
  await Promise.all(donors.flatMap((d) => [d.post(`/api/cases/${id}/pledge`), d.post(`/api/cases/${id}/pledge`)]));
  let now = await view(family, id);
  assert.equal(now.view.bagsPledged, 14);

  await Promise.all(now.pledges.slice(0, 11).map((p) => family.post(`/api/pledges/${p.id}`, { outcome: "completed" })));
  now = await view(family, id);
  assert.deepEqual([now.view.bagsCompleted, now.view.status], [11, "open"]);

  await family.post(`/api/pledges/${now.pledges.find((p) => p.status === "on_the_way").id}`, { outcome: "completed" });
  now = await view(family, id);
  assert.deepEqual([now.view.bagsCompleted, now.view.status], [12, "fulfilled"]);

  // The two donors still on the road are released, the twelve others rest 90 or 120 days.
  const inboxes = await Promise.all(donors.map((d) => d.get("/api/alerts")));
  assert.equal(inboxes.filter((r) => r.data.alerts.some((a) => a.kind === "donor_released")).length, 2);
  const profiles = (await Promise.all(donors.map((d) => d.get("/api/me/export")))).map((r) => r.data.profile);
  const rests = profiles.filter((p) => p.lastDonationAt);
  assert.equal(rests.length, 12);
  for (const p of rests) {
    const days = Math.round((new Date(p.nextEligibleAt) - new Date(p.lastDonationAt)) / 86_400_000);
    assert.equal(days, p.sex === "F" ? 120 : 90);
  }

  const scan = await visitor.get(`/q/${now.view.code}?l=fr`);
  assert.equal(scan.headers.get("location"), "/fr/urgent?wilaya=31&from=covered");
});

test("a donor heads to one case at a time, and gets the family's number only then", async () => {
  const family = await newDonor({ type: "A+" });
  const { id } = (await family.post("/api/cases", request())).data.case;
  const helper = await newDonor();
  assert.equal((await helper.post(`/api/cases/${id}/contact`)).status, 403);
  await helper.post(`/api/cases/${id}/pledge`);
  assert.equal((await helper.post(`/api/cases/${id}/contact`)).data.phone, "+213770112233");
  const other = (await family.post("/api/cases", request())).data.case;
  assert.equal((await helper.post(`/api/cases/${other.id}/pledge`)).data.error, "pledged_elsewhere");
});

test("blood slips open for the local team only, through a personal link", async () => {
  const family = await newDonor({ type: "A+" });
  const form = new FormData();
  form.set("purpose", "bon_de_sang");
  form.set("file", new File([PNG], "slip.png", { type: "image/png" }));
  const slip = (await family.post("/api/files", form)).data.id;
  await family.post("/api/cases", request({ slipFileId: slip }));

  assert.equal((await donor.post(`/api/files/${slip}/link`)).status, 403);
  const { url } = (await hospital.post(`/api/files/${slip}/link`)).data;
  assert.equal((await hospital.get(url)).status, 200);
  assert.equal((await donor.get(url)).status, 403);
  assert.equal((await hospital.get(url.replace(/exp=\d+/, "exp=9999999999"))).status, 403);
});

test("unverified posts stay within 15 km until a local team verifies them", async () => {
  const family = await newDonor({ type: "A+" });
  const { id } = (await family.post("/api/cases", request())).data.case;
  const posted = (await view(family, id)).view;
  assert.deepEqual([posted.verification, posted.radarRadiusKm, posted.radarNextAt], ["pending", 15, null]);
  assert.equal((await donor.post(`/api/cases/${id}/verify`, { decision: "verified" })).status, 403);
  const { context } = (await club.post(`/api/cases/${id}/verify`, { decision: "verified" })).data;
  assert.deepEqual([context.view.verification, context.view.radarRadiusKm], ["verified", 30]);
});

test("roles cannot be taken, only granted", async () => {
  const me = { fullName: "متبرّع", bloodType: "O+", sex: "M", wilayaId: 31, role: "super_admin" };
  const sneaky = await newDonor({ type: "O+" });
  await sneaky.call("PUT", "/api/me", me);
  assert.equal((await sneaky.post("/api/admin/season", { season: "summer" })).status, 403);
  assert.equal((await club.post(`/api/orgs/${openCase.orgId}/stock`, { levels: { "O-": "low" } })).status, 403);
  assert.equal((await hospital.post(`/api/orgs/${openCase.orgId}/stock`, { levels: { "O-": "low" } })).status, 200);
});

test("writes coming from another site are refused", async () => {
  const from = { "sec-fetch-site": "cross-site" };
  assert.equal((await hospital.post(`/api/orgs/${openCase.orgId}/stock`, { levels: { "O-": "low" } }, from)).status, 403);
});

test("a ticket scanned twice counts once", async () => {
  const drive = (await visitor.get("/api/drives?wilaya=31")).data.drives[0];
  const guest = await newDonor({ type: "O+", sex: "F" });
  const { token } = (await guest.post(`/api/drives/${drive.id}/ticket`)).data.ticket;
  const scan = (who) => who.post("/api/checkins", { driveId: drive.id, token, stage: "arrived" });
  assert.equal((await scan(hospital)).status, 403);
  const [first, second] = [await scan(club), await scan(club)];
  assert.deepEqual([first.data.already, second.data.already], [false, true]);
  assert.equal(first.data.progress.arrived, second.data.progress.arrived);
});

test("concurrent completions never exceed bags_needed", async () => {
  const family = await newDonor({ type: "A+", sex: "F" });
  const { id } = (await family.post("/api/cases", request({ bagsNeeded: 5 }))).data.case;
  const donors = await Promise.all(Array.from({ length: 10 }, (_, i) => newDonor({ sex: i % 2 ? "F" : "M" })));
  await Promise.all(donors.map((d) => d.post(`/api/cases/${id}/pledge`)));
  const ctx = await view(family, id);
  assert.equal(ctx.view.bagsPledged, 10);
  await Promise.all(ctx.pledges.map((p) => family.post(`/api/pledges/${p.id}`, { outcome: "completed" })));
  const done = await view(family, id);
  assert.equal(done.view.bagsCompleted, 5);
  assert.equal(done.view.status, "fulfilled");
  const scan = await visitor.get(`/q/${done.view.code}?l=fr`);
  assert.equal(scan.headers.get("location"), "/fr/urgent?wilaya=31&from=covered");
  const page = await visitor.get("/fr/urgent?wilaya=31&from=covered");
  assert.equal(page.status, 200);
  assert.match(page.data, /Alhamdulillah/);
});

test("medical cooldown blocks a new pledge and exposes next_eligible_at", async () => {
  const family = await newDonor({ type: "A+" });
  const first = (await family.post("/api/cases", request({ bagsNeeded: 6 }))).data.case;
  const donor = await newDonor({ sex: "F" });
  await donor.post(`/api/cases/${first.id}/pledge`);
  const ctx = await view(family, first.id);
  await family.post(`/api/pledges/${ctx.pledges[0].id}`, { outcome: "completed" });

  const profile = (await donor.get("/api/me/export")).data.profile;
  assert.equal(profile.sex, "F");
  assert.ok(profile.lastDonationAt && profile.nextEligibleAt);
  assert.equal(Math.round((new Date(profile.nextEligibleAt) - new Date(profile.lastDonationAt)) / 86_400_000), 120);

  const second = (await family.post("/api/cases", request({ bagsNeeded: 3 }))).data.case;
  assert.equal((await donor.post(`/api/cases/${second.id}/pledge`)).data.error, "cooldown");
});

test("idempotency keys dedupe retried pledge and check-in mutations", async () => {
  const family = await newDonor({ type: "A+" });
  const { id } = (await family.post("/api/cases", request({ bagsNeeded: 10 }))).data.case;
  const donor = await newDonor();
  const key = randomUUID();
  const first = await donor.post(`/api/cases/${id}/pledge`, { idempotencyKey: key });
  const retry = await donor.post(`/api/cases/${id}/pledge`, { idempotencyKey: key });
  assert.equal(first.status, 200);
  assert.equal(retry.status, 200);
  const ctx = await view(family, id);
  assert.equal(ctx.view.bagsPledged, 1);

  const drive = (await visitor.get("/api/drives?wilaya=31")).data.drives[0];
  const guest = await newDonor({ type: "O+", sex: "F" });
  const { token } = (await guest.post(`/api/drives/${drive.id}/ticket`)).data.ticket;
  const scanKey = randomUUID();
  const initial = await club.post("/api/checkins", { driveId: drive.id, token, stage: "arrived", idempotencyKey: scanKey });
  assert.equal(initial.data.already, false);
  const [a, b] = await Promise.all([
    club.post("/api/checkins", { driveId: drive.id, token, stage: "arrived", idempotencyKey: scanKey }),
    club.post("/api/checkins", { driveId: drive.id, token, stage: "arrived", idempotencyKey: scanKey }),
  ]);
  assert.equal(a.data.already, true);
  assert.equal(b.data.already, true);
  assert.equal(initial.data.progress.arrived, b.data.progress.arrived);
});

test("privilege escalation fields on /api/me are ignored", async () => {
  const sneaky = await newDonor({ type: "O+" });
  await sneaky.call("PATCH", "/api/me", { role: "super_admin", verification_status: "verified", organization_members: [{ orgId: openCase.orgId }] });
  await sneaky.call("PUT", "/api/me", {
    fullName: "متبرّع", bloodType: "O+", sex: "M", wilayaId: 31,
    role: "super_admin", verification_status: "verified", organization_members: [],
  });
  const profile = (await sneaky.get("/api/me/export")).data.profile;
  assert.equal(profile.role, "citizen");
  assert.equal((await sneaky.post("/api/admin/season", { season: "summer" })).status, 403);
});

test("private documents require a signed per-user link", async () => {
  const family = await newDonor({ type: "A+" });
  const form = new FormData();
  form.set("purpose", "bon_de_sang");
  form.set("file", new File([PNG], "slip.png", { type: "image/png" }));
  const slip = (await family.post("/api/files", form)).data.id;
  await family.post("/api/cases", request({ slipFileId: slip }));
  assert.equal((await donor.get(`/api/files/${slip}`)).status, 403);
  assert.equal((await donor.post(`/api/files/${slip}/link`)).status, 403);
  const { url } = (await hospital.post(`/api/files/${slip}/link`)).data;
  assert.equal((await hospital.get(url)).status, 200);
  assert.equal((await donor.get(url)).status, 403);
});

test("story cards render and the post-donation pride card unlocks only after completion", async () => {
  const site = await visitor.get("/api/story/site/home?l=fr&format=og");
  assert.equal(site.status, 200);
  assert.equal(site.headers.get("content-type"), "image/png");

  const family = await newDonor({ type: "A+" });
  const { id } = (await family.post("/api/cases", request({ bagsNeeded: 4 }))).data.case;
  const donor = await newDonor();
  await donor.post(`/api/cases/${id}/pledge`);
  const ctx = await view(family, id);
  assert.equal((await visitor.get(`/api/story/pride/${ctx.pledges[0].id}?l=fr`)).status, 404);
  assert.equal((await family.post(`/api/pledges/${ctx.pledges[0].id}`, { outcome: "completed" })).status, 200);
  const pride = await visitor.get(`/api/story/pride/${ctx.pledges[0].id}?l=fr`);
  assert.equal(pride.status, 200);
  assert.equal(pride.headers.get("content-type"), "image/png");
});

test("native-camera check-in page protects donor PII", async () => {
  const drive = (await visitor.get("/api/drives?wilaya=31")).data.drives[0];
  const guest = await newDonor({ type: "O+", sex: "F" });
  const { token } = (await guest.post(`/api/drives/${drive.id}/ticket`)).data.ticket;
  const anon = await visitor.get(`/fr/checkin/${token}`);
  // Next 16 emits either a 307 header or a streaming NEXT_REDIRECT payload for Server Components.
  const target = anon.headers.get("location") || anon.data;
  assert.ok(anon.status === 307 || anon.status === 200);
  assert.match(target, /\/fr\/login\?next=%2Ffr%2Fcheckin%2F/);
  const citizen = await guest.get(`/fr/checkin/${token}`);
  assert.equal(citizen.status, 200);
  assert.match(citizen.data, /Aucune donnée personnelle/);
  assert.doesNotMatch(citizen.data, /Confirmer l(?:&#x27;|')arrivée/);
  const staff = await club.get(`/fr/checkin/${token}`);
  assert.equal(staff.status, 200);
  assert.match(staff.data, /Confirmer l(?:&#x27;|')arrivée/);
});

test("a club gets its powers on approval and loses them on revocation", async () => {
  const lead = await newDonor({ type: "A+", wilaya: 27 });
  const form = new FormData();
  form.set("purpose", "org_proof");
  form.set("file", new File([PNG], "agrement.png", { type: "image/png" }));
  const proofFileId = (await lead.post("/api/files", form)).data.id;
  const org = { nameAr: "نادي الاختبار", nameFr: "Club Test", orgType: "youth_club", wilayaId: 27, address: "Mostaganem", proofFileId };
  const { id } = (await lead.post("/api/orgs", org)).data;
  const publish = () =>
    lead.post("/api/drives", {
      organizationId: id,
      titleAr: "حملة",
      titleFr: "Collecte",
      address: "Campus",
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      endsAt: new Date(Date.now() + 90_000_000).toISOString(),
      targetDonors: 10,
    });
  assert.equal((await publish()).status, 403);
  await admin.post(`/api/admin/orgs/${id}`, { decision: "verified" });
  assert.equal((await publish()).status, 200);
  await admin.post(`/api/admin/orgs/${id}`, { decision: "suspended" });
  assert.equal((await publish()).status, 403);
});

test("settings have their own page, separate from the account page", async () => {
  // Anonymous visitors are sent to sign in, like for /me.
  const anon = await new Person().get("/fr/settings");
  assert.ok([200, 307].includes(anon.status), `settings for anon: ${anon.status}`);
  const where = `${anon.headers.get("location") ?? ""} ${typeof anon.data === "string" ? anon.data : ""}`;
  assert.match(where, /\/fr\/login\?next=(%2Ffr%2Fsettings|\/fr\/settings)/);

  const settings = await donor.get("/fr/settings");
  assert.equal(settings.status, 200, JSON.stringify(settings.data).slice(0, 200));
  // The settings buttons live here now…
  assert.match(settings.data, /Paramètres/);
  assert.match(settings.data, /Télécharger mes données/);
  assert.match(settings.data, /Déconnexion/);
  // …including the language, theme and notifications choices.
  assert.match(settings.data, /Langue/);
  assert.match(settings.data, /Thème/);
  assert.match(settings.data, /Clair/);
  assert.match(settings.data, /Sombre/);
  assert.match(settings.data, /Notifications/);

  // …and the account page no longer carries them, but links to Settings from its corner.
  const me = await donor.get("/fr/me");
  assert.equal(me.status, 200);
  assert.doesNotMatch(me.data, /Télécharger mes données/);
  assert.match(me.data, /\/fr\/settings/);

  // The top bar shows only the logo and the site name: no Paramètres, no
  // language switch, no theme button, no alerts bell on the signed-in home.
  const home = await donor.get("/fr");
  assert.equal(home.status, 200);
  assert.doesNotMatch(home.data, /href="\/fr\/settings"/);
  assert.doesNotMatch(home.data, /hrefLang=/);
  assert.doesNotMatch(home.data, /Changer le thème/);
  assert.doesNotMatch(home.data, /href="\/fr\/alerts"/);
  assert.match(home.data, /Hayat/);

  // The inbox moved to Mon compte, where the alerts button now lives.
  assert.match(me.data, /href="\/fr\/alerts"/);
});
