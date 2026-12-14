import { z } from "zod";

export const env = z
  .object({
    VITE_API_URL: z.url(),
    // D-106: the development banner and the demo account.
    VITE_DEMO_ENABLED: z.stringbool().default(false),
  })
  .parse(import.meta.env);
