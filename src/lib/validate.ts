import { z } from "zod";
import { BLOOD_TYPES, COMPONENTS, STOCK_LEVELS } from "./blood";
import { normalizePhone } from "./phone";

export const phoneSchema = z
  .string()
  .max(24)
  .transform((v, ctx) => {
    const phone = normalizePhone(v);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "phone_invalid" });
      return z.NEVER;
    }
    return phone;
  });

export const uuidSchema = z.guid();
export const bloodTypeSchema = z.enum(BLOOD_TYPES);
export const componentSchema = z.enum(COMPONENTS);
export const stockLevelSchema = z.enum(STOCK_LEVELS);
export const wilayaSchema = z.coerce.number().int().min(1).max(69);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const range = z.tuple([time, time]);

export const caseInput = z.object({
  idempotencyKey: uuidSchema,
  bloodType: bloodTypeSchema,
  component: componentSchema,
  bagsNeeded: z.coerce.number().int().min(1).max(30),
  wilayaId: wilayaSchema,
  organizationId: uuidSchema.nullish(),
  placeName: z.string().trim().max(120).nullish(),
  note: z.string().trim().max(300).nullish(),
  contactPhone: phoneSchema,
  slipFileId: uuidSchema.nullish(),
});

/** Date of birth: a real past date, donors/helpers aged 16+. */
export const dateOfBirthSchema = z.iso.date().refine(
  (value) => {
    const dob = new Date(`${value}T00:00:00Z`);
    const now = new Date();
    let age = now.getUTCFullYear() - dob.getUTCFullYear();
    const months = now.getUTCMonth() - dob.getUTCMonth();
    if (months < 0 || (months === 0 && now.getUTCDate() < dob.getUTCDate())) age -= 1;
    return age >= 16 && age <= 110;
  },
  { message: "dob_invalid" },
);

export const profileInput = z.object({
  fullName: z.string().trim().min(2).max(80),
  bloodType: bloodTypeSchema.nullish(),
  sex: z.enum(["M", "F"]).nullish(),
  dateOfBirth: dateOfBirthSchema.nullish(),
  wilayaId: wilayaSchema,
  communeId: z.coerce.number().int().positive().nullish(),
  givesPlatelets: z.boolean().default(false),
  consent: z.literal(true).optional(),
});

export const profilePatch = z.object({
  isDonorActive: z.boolean().optional(),
  givesPlatelets: z.boolean().optional(),
  lastDonationAt: z.iso.date().nullish(),
  locale: z.enum(["ar", "fr"]).optional(),
});

export const orgInput = z.object({
  nameAr: z.string().trim().min(3).max(120),
  nameFr: z.string().trim().min(3).max(120),
  orgType: z.enum(["hospital_cts", "association", "youth_club", "red_crescent", "mosque"]),
  claimOrgId: uuidSchema.nullish(),
  wilayaId: wilayaSchema,
  communeId: z.coerce.number().int().positive().nullish(),
  address: z.string().trim().min(3).max(200),
  publicPhone: z.string().trim().max(24).nullish(),
  note: z.string().trim().max(500).nullish(),
  proofFileId: uuidSchema,
});

export const driveInput = z
  .object({
    organizationId: uuidSchema,
    titleAr: z.string().trim().min(3).max(120),
    titleFr: z.string().trim().min(3).max(120),
    address: z.string().trim().min(3).max(200),
    communeId: z.coerce.number().int().positive().nullish(),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    targetDonors: z.coerce.number().int().min(1).max(5000),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), { message: "drive_dates", path: ["endsAt"] });

export const stockInput = z.object({
  levels: z.partialRecord(bloodTypeSchema, stockLevelSchema),
});

export const hoursInput = z.object({
  always: z.boolean().optional(),
  weekdays: z.array(range).max(3).optional(),
  weekend: z.array(range).max(3).optional(),
  ramadan: z.array(range).max(3).optional(),
});

export const checkinInput = z.object({
  token: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[0-9a-f]{8}(-[0-9a-f-]{27})?$/), // full code, or the 8 characters printed under it
  driveId: uuidSchema,
  stage: z.enum(["arrived", "donated"]),
  at: z.iso.datetime({ offset: true }).optional(),
  idempotencyKey: uuidSchema.optional(),
});

export const broadcastInput = z.object({
  messageAr: z.string().trim().min(5).max(240),
  messageFr: z.string().trim().min(5).max(240),
  bloodType: bloodTypeSchema.nullish(),
  wilayaId: wilayaSchema.nullish(),
  hours: z.coerce.number().int().min(1).max(168),
});

/* --------------------------- passwordless auth --------------------------- */

export const CONSENT_VERSION = "2026-1";

export const registerInput = z.object({
  phone: phoneSchema,
  firstName: z.string().trim().min(1).max(40),
  lastName: z.string().trim().min(1).max(40),
  dateOfBirth: dateOfBirthSchema,
  wilayaId: wilayaSchema,
  communeId: z.coerce.number().int().positive().nullish(),
  consent: z.literal(true),
});

export const loginInput = z.object({
  phone: phoneSchema,
  dateOfBirth: z.iso.date(),
});
