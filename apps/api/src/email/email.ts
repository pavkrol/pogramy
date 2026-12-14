import type { FastifyBaseLogger } from "fastify";

import { isDemoAddress } from "../demo/constants.js";
import type { Env } from "../env.js";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  send(email: Email): Promise<void>;
}

export class MemoryEmailSender implements EmailSender {
  readonly sent: Email[] = [];

  send(email: Email): Promise<void> {
    this.sent.push(email);
    return Promise.resolve();
  }
}

// Logs links with tokens: development only (SR-DATA-02).
class ConsoleEmailSender implements EmailSender {
  constructor(private readonly log: FastifyBaseLogger) {}

  send(email: Email): Promise<void> {
    this.log.info(`[dev email] to ${email.to}: ${email.subject}\n${email.text}`);
    return Promise.resolve();
  }
}

interface ResendConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
}

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly config: ResendConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async send(email: Email): Promise<void> {
    const response = await this.fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.config.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: this.config.from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        ...(this.config.replyTo && { reply_to: this.config.replyTo }),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    // The status only: the body may echo the recipient (SR-DATA-02).
    if (!response.ok) {
      throw new Error(`Resend rejected the email: HTTP ${response.status}`);
    }
  }
}

// D-106: nothing goes to the demo world, whose addresses do not exist.
export const skippingDemo = (sender: EmailSender): EmailSender => ({
  send: (email) => (isDemoAddress(email.to) ? Promise.resolve() : sender.send(email)),
});

export const createEmailSender = (env: Env, log: FastifyBaseLogger): EmailSender =>
  skippingDemo(senderFor(env, log));

const senderFor = (env: Env, log: FastifyBaseLogger): EmailSender => {
  switch (env.NODE_ENV) {
    case "development":
      return new ConsoleEmailSender(log);
    case "test":
      return new MemoryEmailSender();
    case "production":
      if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
        throw new Error("Resend is not configured");
      }
      return new ResendEmailSender({
        apiKey: env.RESEND_API_KEY,
        from: env.EMAIL_FROM,
        ...(env.EMAIL_REPLY_TO && { replyTo: env.EMAIL_REPLY_TO }),
      });
  }
};
