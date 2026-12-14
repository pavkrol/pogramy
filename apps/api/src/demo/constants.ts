// D-106: every demo player has an address in a reserved domain that never receives mail.
export const DEMO_EMAIL_DOMAIN = "demo.pogramy.invalid";

export const DEMO_ACCOUNT_EMAIL = `demo@${DEMO_EMAIL_DOMAIN}`;

export const isDemoAddress = (address: string) =>
  address.toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`);
