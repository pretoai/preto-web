import { z } from 'zod';

export const workspaceSettingsSchema = z.object({
  name: z.string().min(1, 'Workspace name is required').max(50, 'Name must be 50 characters or less'),
  timezone: z.string().min(1, 'Please select a timezone'),
  currency: z.enum(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).default('USD'),
  monthlyBudget: z.number().min(0, 'Budget must be positive').optional(),
});

export type WorkspaceSettingsFormData = z.infer<typeof workspaceSettingsSchema>;

export const workspaceCreationSchema = z.object({
  name: z.string().min(1, 'Workspace name is required').max(50, 'Name must be 50 characters or less'),
});

export type WorkspaceCreationFormData = z.infer<typeof workspaceCreationSchema>;

export const workspaceDeletionSchema = z.object({
  confirmationName: z.string().min(1, 'Please type the workspace name to confirm'),
});

export type WorkspaceDeletionFormData = z.infer<typeof workspaceDeletionSchema>;
