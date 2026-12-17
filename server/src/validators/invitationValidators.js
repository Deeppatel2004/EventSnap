import { z } from "zod";

export const createInvitationSchema = z.object({
  role: z.enum(["contributor", "viewer"], {
    error: "Role must be contributor or viewer",
  }).optional(),
  expiresAt: z.coerce
    .date({ error: "Expiry must be a valid date" })
    .refine((d) => d > new Date(), { message: "Expiry must be in the future" })
    .nullable()
    .optional(),
  maxUses: z.number({ error: "maxUses must be a number" }).int().min(1, "maxUses must be at least 1").max(10000).nullable().optional(),
});