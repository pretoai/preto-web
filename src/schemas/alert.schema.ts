import { z } from 'zod';

export const alertRuleSchema = z.object({
  name: z.string().min(1, 'Alert name is required').max(100, 'Name must be 100 characters or less'),
  type: z.enum([
    'budget_threshold',
    'model_budget',
    'cost_spike',
    'daily_summary',
    'error_rate',
  ], {
    required_error: 'Please select an alert type',
  }),
  threshold: z.number().min(0, 'Threshold must be positive').optional(),
  channels: z.object({
    email: z.boolean(),
    slack: z.boolean(),
    webhook: z.boolean(),
  }),
  cooldownHours: z.number().min(1, 'Cooldown must be at least 1 hour').max(168, 'Cooldown cannot exceed 1 week'),
  isActive: z.boolean().default(true),
});

export type AlertRuleFormData = z.infer<typeof alertRuleSchema>;
