import type { MagicLinkInput } from "@pogramy/validation";
import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EmailRequestForm } from "./email-request-form";

const Harness = ({ send }: { send: (input: MagicLinkInput) => Promise<null> }) => (
  <EmailRequestForm
    request={useMutation({ mutationFn: send })}
    submitLabel="Wyślij link"
    sentMessage="Link jest w drodze."
  />
);

const renderForm = (send = vi.fn(() => Promise.resolve(null))) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness send={send} />
    </QueryClientProvider>,
  );
  return { send, user: userEvent.setup() };
};

describe("EmailRequestForm", () => {
  it("shows a validation error and sends nothing for an invalid email", async () => {
    const { send, user } = renderForm();

    await user.type(screen.getByRole("textbox", { name: "E-mail" }), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Wyślij link" }));

    expect(await screen.findByText("Podaj poprawny adres e-mail")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveAttribute("aria-invalid", "true");
    expect(send).not.toHaveBeenCalled();
  });

  it("sends a normalised email and confirms", async () => {
    const { send, user } = renderForm();

    await user.type(screen.getByRole("textbox", { name: "E-mail" }), "  Gracz@Example.com ");
    await user.click(screen.getByRole("button", { name: "Wyślij link" }));

    expect(await screen.findByText("Link jest w drodze.")).toBeVisible();
    expect(send).toHaveBeenCalledWith({ email: "gracz@example.com" }, expect.anything());
  });
});
