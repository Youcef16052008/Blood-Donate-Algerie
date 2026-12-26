import { eq } from "drizzle-orm";
import { db } from "@/db";
import { communes, profiles, wilayas } from "@/db/schema";
import { CONSENT_VERSION, registerInput } from "@/lib/validate";
import { audit } from "@/server/audit";
import { createSession, promoteConfiguredAdmin } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";

/**
 * Passwordless sign-up: first name, last name, date of birth, the wilaya and
 * commune the person lives in now, and a mobile number. The phone number plus
 * the date of birth become the credentials for later sign-ins — no SMS code,
 * no password.
 */
export const POST = route(async (req) => {
  const input = registerInput.parse(await readJson(req));

  const [existing] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.phone, input.phone));
  if (existing) throw new ApiError(409, "phone_taken");

  const [place] = input.communeId
    ? await db.select().from(communes).where(eq(communes.id, input.communeId))
    : await db.select().from(wilayas).where(eq(wilayas.id, input.wilayaId));
  if (!place || ("wilayaId" in place && place.wilayaId !== input.wilayaId)) throw new ApiError(400, "invalid");

  const fullName = `${input.firstName} ${input.lastName}`.trim();
  const [profile] = await db
    .insert(profiles)
    .values({
      fullName,
      phone: input.phone,
      dateOfBirth: input.dateOfBirth,
      wilayaId: input.wilayaId,
      communeId: input.communeId ?? null,
      lat: place.lat,
      lng: place.lng,
      consentAcceptedAt: new Date(),
      consentVersion: CONSENT_VERSION,
    })
    .returning();

  await promoteConfiguredAdmin(profile.id, profile.phone ?? input.phone, profile.role);
  await audit(profile.id, "consent.accept", "profiles", profile.id, { version: CONSENT_VERSION });
  await createSession(profile.id);
  return { ok: true, onboarded: true };
});
