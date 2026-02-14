import { z } from 'zod';

export const billingTierSchema = z.enum(['free', 'pro', 'business']);

export type BillingTier = z.infer<typeof billingTierSchema>;

export const upgradeSchema = z.object({
  tier: billingTierSchema,
  confirmUpgrade: z.boolean().refine((val) => val === true, {
    message: 'Please confirm the upgrade',
  }),
});

export type UpgradeFormData = z.infer<typeof upgradeSchema>;

export const downgradeSchema = z.object({
  tier: billingTierSchema,
  confirmDowngrade: z.boolean().refine((val) => val === true, {
    message: 'Please confirm the downgrade',
  }),
  understandConsequences: z.boolean().refine((val) => val === true, {
    message: 'Please acknowledge that you understand the consequences',
  }),
});

export type DowngradeFormData = z.infer<typeof downgradeSchema>;
