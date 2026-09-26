import type { FastifyBaseLogger } from "fastify";
import type { Env } from "../env.js";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  send(email: Email): Promise<void>;
}

// Collects emails in memory, so tests can read the links they contain.
export class MemoryEmailSender implements EmailSender {
  readonly sent: Email[] = [];

  send(email: Email): Promise<void> {
    this.sent.push(email);
    return Promise.resolve();
  }
}

// Development only: prints the email, links included, so sign-in works without a provider.
// Never used in production, where it would put tokens in the logs (SR-DATA-02).
class ConsoleEmailSender implements EmailSender {
  constructor(private readonly log: FastifyBaseLogger) {}

  send(email: Email): Promise<void> {
    this.log.info(`[dev email] to ${email.to}: ${email.subject}\n${email.text}`);
    return Promise.resolve();
  }
}

export function createEmailSender(env: Env, log: FastifyBaseLogger): EmailSender {
  switch (env.NODE_ENV) {
    case "development":
      return new ConsoleEmailSender(log);
    case "test":
      return new MemoryEmailSender();
    case "production":
      // Resend comes with its API key (tech-stack.md, "Accounts to set up").
      throw new Error("No email provider is configured for production");
  }
}
