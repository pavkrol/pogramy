import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { myPhotoQuery } from "@/api/profile/queries";

import { PhotoField } from "./photo-field";

type Me = NonNullable<Awaited<ReturnType<NonNullable<typeof myPhotoQuery.queryFn>>>>;
type Review = NonNullable<Me["photoReview"]>;

const photo = { url: "https://example.com/512.webp", thumbnailUrl: "https://example.com/128.webp" };

const renderField = (review: Partial<Review> | null, { hasApprovedPhoto = true } = {}) => {
  const client = new QueryClient();
  client.setQueryData(myPhotoQuery.queryKey, {
    id: "ola",
    profile: { id: "ola", photo: hasApprovedPhoto ? photo : null },
    photoReview: review && {
      status: "REJECTED",
      photo: null,
      rejectedCategory: null,
      rejectionMessage: null,
      canRequestReview: false,
      ...review,
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider i18n={i18n}>
        <PhotoField />
      </I18nProvider>
    </QueryClientProvider>,
  );
};

describe("PhotoField (D-105)", () => {
  it("explains the model's rejection and offers a review", () => {
    renderField({ rejectedCategory: "CONTACT", photo, canRequestReview: true });

    expect(screen.getByRole("alert")).toHaveTextContent("Zdjęcie nie zostało zaakceptowane");
    expect(screen.getByText(/Zawiera dane kontaktowe\./)).toBeVisible();
    expect(screen.getByText(/inni widzą poprzednie zdjęcie\./)).toBeVisible();
    expect(screen.getByRole("button", { name: "Poproś o sprawdzenie" })).toBeVisible();
  });

  it("says nothing about a previous photo when there is none", () => {
    renderField(
      { rejectedCategory: "VULGAR", photo, canRequestReview: true },
      { hasApprovedPhoto: false },
    );

    expect(screen.getByText(/Zawiera wulgarne gesty albo napisy\./)).toBeVisible();
    expect(screen.queryByText(/poprzednie zdjęcie/)).not.toBeInTheDocument();
  });

  it("shows the admin's own words and offers no review", () => {
    renderField({ rejectedCategory: "OTHER", rejectionMessage: "Na zdjęciu jest ktoś inny." });

    expect(screen.getByText(/Na zdjęciu jest ktoś inny\./)).toBeVisible();
    expect(screen.getByText(/Wybierz inne, żeby inni mogli je zobaczyć\./)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Poproś o sprawdzenie" })).not.toBeInTheDocument();
  });

  it("marks a photo that is being checked", () => {
    renderField({ status: "PENDING", photo });

    expect(screen.getByText("W weryfikacji")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
