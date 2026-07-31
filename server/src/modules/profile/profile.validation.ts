import { z } from "zod";

export const updateProfileSchema = z.object({
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1000).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;