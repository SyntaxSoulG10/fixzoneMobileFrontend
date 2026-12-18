import { z } from 'zod';

/**
 * Single source of truth for password rules. Screens use the zod schemas to
 * validate and `getPasswordChecks` to drive live checklists / strength meters.
 */
export const PASSWORD_MIN_LENGTH = 8;

const SPECIAL_CHAR = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

export const PASSWORD_RULES = [
  { key: 'minLength', label: `At least ${PASSWORD_MIN_LENGTH} characters`, test: (p: string) => p.length >= PASSWORD_MIN_LENGTH },
  { key: 'upper', label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { key: 'lower', label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { key: 'number', label: 'One number', test: (p: string) => /[0-9]/.test(p) },
  { key: 'special', label: 'One special character', test: (p: string) => SPECIAL_CHAR.test(p) },
] as const;

export type PasswordRuleKey = (typeof PASSWORD_RULES)[number]['key'];
export type PasswordChecks = Record<PasswordRuleKey, boolean>;

export function getPasswordChecks(password: string): PasswordChecks {
  return Object.fromEntries(PASSWORD_RULES.map(rule => [rule.key, rule.test(password)])) as PasswordChecks;
}

/** Number of satisfied rules, 0–5. */
export function getPasswordScore(password: string): number {
  return PASSWORD_RULES.filter(rule => rule.test(password)).length;
}

export type PasswordStrength = 'none' | 'weak' | 'medium' | 'strong';

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return 'none';
  const score = getPasswordScore(password);
  if (score <= 2) return 'weak';
  if (score < PASSWORD_RULES.length) return 'medium';
  return 'strong';
}

export const passwordSchema = z
  .string()
  .min(1, 'Password is required')
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .regex(/[A-Z]/, 'Password must contain at least 1 uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least 1 lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least 1 number')
  .regex(SPECIAL_CHAR, 'Password must contain at least 1 special character');

export const emailSchema = z.string().trim().min(1, 'Email is required').email('Enter a valid email address');

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required')
      .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine(v => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password',
  })
  .refine(v => v.confirmPassword === v.newPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine(v => v.confirmPassword === v.newPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
