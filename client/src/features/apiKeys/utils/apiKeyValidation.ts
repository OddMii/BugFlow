import { z } from 'zod';

export const API_KEY_NAME_MIN_LENGTH = 2;
export const API_KEY_NAME_MAX_LENGTH = 50;

// Same rule as the server (trimmed, 2–50 characters); here it only gives quick feedback.
export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(API_KEY_NAME_MIN_LENGTH, `Name must be at least ${API_KEY_NAME_MIN_LENGTH} characters.`)
    .max(API_KEY_NAME_MAX_LENGTH, `Name must be at most ${API_KEY_NAME_MAX_LENGTH} characters.`),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
