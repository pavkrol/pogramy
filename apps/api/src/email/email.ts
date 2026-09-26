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

export const createEmailSender = (env: Env, log: FastifyBaseLogger): EmailSender => {
  switch (env.NODE_ENV) {
    case "development":
      return new ConsoleEmailSender(log);
    case "test":
      return new MemoryEmailSender();
    case "production":
      throw new Error("No email provider is configured for production");
  }
};
