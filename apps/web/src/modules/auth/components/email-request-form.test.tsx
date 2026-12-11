import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EmailRequestForm } from "./email-request-form";

const renderForm = () => {
  const onSubmit = vi.fn();
  render(
    <I18nProvider i18n={i18n}>
      <EmailRequestForm onSubmit={onSubmit} pending={false} error={null} />
    </I18nProvider>,
  );
  return { onSubmit, user: userEvent.setup() };
};

describe("EmailRequestForm", () => {
  it("shows a validation error and sends nothing for an invalid email", async () => {
    const { onSubmit, user } = renderForm();

    await user.type(screen.getByRole("textbox", { name: "E-mail" }), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Wyślij link" }));

    expect(await screen.findByText("Podaj poprawny adres e-mail")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a normalised email", async () => {
    const { onSubmit, user } = renderForm();

    await user.type(screen.getByRole("textbox", { name: "E-mail" }), "  Gracz@Example.com ");
    await user.click(screen.getByRole("button", { name: "Wyślij link" }));

    expect(onSubmit).toHaveBeenCalledWith({ email: "gracz@example.com" }, expect.anything());
  });
});
