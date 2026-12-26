import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { loginInput } from "@/lib/validate";
import { createSession, promoteConfiguredAdmin } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";
import { safeEqual } from "@/server/settings";

/**
 * Passwordless sign-in: the mobile number chosen at registration plus the
 * date of birth declared then. No SMS needed, so this works on every
 * deployment whether or not an SMS provider is configured.
 */
export const POST = route(async (req) => {
  const { phone, dateOfBirth } = loginInput.parse(await readJson(req));

  const [profile] = await db.select().from(profiles).where(eq(profiles.phone, phone));
  if (!profile) throw new ApiError(404, "no_account");
  if (!profile.dateOfBirth || !safeEqual(profile.dateOfBirth, dateOfBirth)) {
    throw new ApiError(401, "dob_wrong");
  }

  await promoteConfiguredAdmin(profile.id, phone, profile.role);
  await createSession(profile.id);
  return { onboarded: Boolean(profile.consentAcceptedAt) };
});
