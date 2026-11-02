import { z } from 'zod';

// Artisan account session contract — matches AuthService token response.
export const tokenSchema = z.object({
  access_token: z.string().min(1), refresh_token: z.string().min(1),
  access_token_expires_at: z.string().refine(value => Number.isFinite(Date.parse(value))),
  refresh_token_expires_at: z.string().refine(value => Number.isFinite(Date.parse(value))),
});
export type Tokens = z.infer<typeof tokenSchema>;
export const profileSchema = z.object({
  id: z.string(), name: z.string(), email: z.string().nullish(),
  phone: z.string().nullish(), trade: z.string().nullish(), status: z.string(),
});
export type Profile = z.infer<typeof profileSchema>;
export const mfaSchema = z.object({
  mfa_ticket: z.string().min(1),
  available_factors: z.union([z.array(z.string()), z.string()]).transform(value => typeof value === 'string' ? value.split(/[,\s]+/).filter(Boolean) : value),
});
export type MfaChallenge = z.infer<typeof mfaSchema>;
