import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(3),

  email: z.string().trim().email(),

  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),

  password: z.string(),
});

export const updateProfileSchema = z.object({
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1000).optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;