import { z } from "zod";

// D-081: plain text; the database has the same limit.
export const MAX_MESSAGE_LENGTH = 1000;

export const sendMessageSchema = z.object({
  playerId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Napisz wiadomość")
    .max(MAX_MESSAGE_LENGTH, `Wiadomość może mieć najwyżej ${MAX_MESSAGE_LENGTH} znaków`),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
