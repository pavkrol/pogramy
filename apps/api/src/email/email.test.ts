import { describe, expect, it, vi } from "vitest";

import { ResendEmailSender } from "./email.js";

const email = { to: "gracz@example.com", subject: "Temat", text: "Treść" };

const sender = (response: Response) => {
  const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(response));
  const resend = new ResendEmailSender(
    {
      apiKey: "re_test",
      from: "Pogramy <no-reply@mail.pogramy.app>",
      replyTo: "kontakt@pogramy.app",
    },
    fetchFn,
  );
  return { resend, fetchFn };
};

describe("ResendEmailSender", () => {
  it("sends the email to the Resend API", async () => {
    const { resend, fetchFn } = sender(new Response("{}", { status: 200 }));
    await resend.send(email);

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.headers).toMatchObject({ authorization: "Bearer re_test" });
    expect(JSON.parse(init?.body as string)).toEqual({
      from: "Pogramy <no-reply@mail.pogramy.app>",
      to: ["gracz@example.com"],
      subject: "Temat",
      text: "Treść",
      reply_to: "kontakt@pogramy.app",
    });
  });

  it("fails without echoing the recipient when Resend rejects the email", async () => {
    const { resend } = sender(new Response("gracz@example.com is invalid", { status: 422 }));
    const error = await resend.send(email).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Resend rejected the email: HTTP 422");
  });
});
