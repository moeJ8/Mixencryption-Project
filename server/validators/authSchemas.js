const { z } = require('zod');
const { hasUnsafeTextChars } = require('../utils/safeText');
const {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIREMENTS_MESSAGE,
  passwordMeetsPolicy,
} = require('../utils/passwordPolicy');

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_REQUIREMENTS_MESSAGE)
  .max(PASSWORD_MAX_LENGTH, 'Password is too long.')
  .refine(passwordMeetsPolicy, PASSWORD_REQUIREMENTS_MESSAGE);

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(4, 'Username must be at least 4 characters.')
  .max(32, 'Username must be at most 32 characters.')
  .regex(/^[a-z0-9._-]+$/, 'Username may only use letters, numbers, dots, underscores, and hyphens.');

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120)
    .refine((value) => !hasUnsafeTextChars(value), 'Name contains invalid characters.'),
  username: usernameSchema,
  email: z.string().trim().toLowerCase().email('A valid email is required.'),
  password: passwordSchema,
});

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email or username is required.')
    .max(320)
    .refine((value) => !hasUnsafeTextChars(value), 'Invalid characters.'),
  password: z.string().min(1, 'Password is required.').max(PASSWORD_MAX_LENGTH),
});

const resendVerificationSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required.'),
});

const emailOnlySchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required.'),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required.'),
});

const setAccountPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required.'),
  password: passwordSchema,
});

const changeAccountPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password.',
    path: ['newPassword'],
  });

module.exports = {
  registerSchema,
  loginSchema,
  setAccountPasswordSchema,
  changeAccountPasswordSchema,
  resendVerificationSchema,
  emailOnlySchema,
  verifyEmailSchema,
  resetPasswordSchema,
};
