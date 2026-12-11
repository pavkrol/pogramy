import { readStored, removeStored, writeStored } from "@/shared/lib/browser-storage";

const KEY = "referral-token";

// REF-03, D-103: the link opened before signing up, asked about once the player is in.
export const rememberReferral = (token: string) => writeStored("local", KEY, token);

export const pendingReferral = () => readStored("local", KEY);

export const forgetReferral = () => removeStored("local", KEY);
