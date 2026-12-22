import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { BioField, type DescriptionReview } from "./bio-field";

const Form = ({ review }: { review: DescriptionReview | null }) => {
  const form = useForm({ defaultValues: { bio: "Gram w środy." } });
  return <BioField registration={form.register("bio")} length={13} review={review} />;
};

const renderField = (review: DescriptionReview | null) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider i18n={i18n}>
        <Form review={review} />
      </I18nProvider>
    </QueryClientProvider>,
  );

describe("BioField (D-105)", () => {
  it("marks a description that is being checked", () => {
    renderField({ status: "IN_REVIEW", canRequestReview: false });

    expect(screen.getByText("W weryfikacji")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explains the model's rejection and offers a review", () => {
    renderField({ status: "REJECTED", rejectedCategory: "CONTACT", canRequestReview: true });

    expect(screen.getByRole("alert")).toHaveTextContent("Opis nie został zaakceptowany");
    expect(screen.getByText(/Zawiera dane kontaktowe\./)).toBeVisible();
    expect(screen.getByRole("button", { name: "Poproś o sprawdzenie" })).toBeVisible();
  });

  it("offers no review after the admin rejected it", () => {
    renderField({ status: "REJECTED", rejectedCategory: "VULGAR", canRequestReview: false });

    expect(screen.getByText(/Zmień go, żeby inni mogli go zobaczyć\./)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Poproś o sprawdzenie" })).not.toBeInTheDocument();
  });

  it("shows the admin's own words instead of the category's sentence", () => {
    renderField({
      status: "REJECTED",
      rejectedCategory: "OTHER",
      rejectionMessage: "Profil służy do szukania partnerów.",
      canRequestReview: false,
    });

    expect(screen.getByText(/Profil służy do szukania partnerów\./)).toBeVisible();
    expect(screen.queryByText(/Narusza zasady aplikacji\./)).not.toBeInTheDocument();
  });

  it("shows nothing extra without a check", () => {
    renderField(null);

    expect(screen.queryByText("W weryfikacji")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
