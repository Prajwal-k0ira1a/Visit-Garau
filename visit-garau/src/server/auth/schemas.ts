import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const clientSchema = z.enum(["web", "mobile"]);

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(200),
  displayName: z.string().trim().min(1).max(80),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
  client: clientSchema.default("web"),
});

/** Mobile sends { refreshToken }. Web sends no body and uses the vg_refresh cookie. */
export const refreshBodySchema = z.object({ refreshToken: z.string().min(1).max(200).optional() });
