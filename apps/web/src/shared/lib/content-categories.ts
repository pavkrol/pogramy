import { t } from "@lingui/core/macro";
import type { CONTENT_CATEGORIES } from "@pogramy/validation";

export type ContentCategory = (typeof CONTENT_CATEGORIES)[number];

// D-105: the reasons the admin picks when rejecting profile content.
export const CONTENT_CATEGORY_LABELS: Record<ContentCategory, string> = {
  get VULGAR() {
    return t`Wulgaryzmy`;
  },
  get SEXUAL() {
    return t`Treści seksualne`;
  },
  get HATE() {
    return t`Nienawiść lub wykluczanie`;
  },
  get HARASSMENT() {
    return t`Obrażanie innych`;
  },
  get VIOLENCE() {
    return t`Groźby lub przemoc`;
  },
  get CONTACT() {
    return t`Dane kontaktowe`;
  },
  get ADVERTISING() {
    return t`Reklama`;
  },
  get OTHER() {
    return t`Inne naruszenie zasad`;
  },
};

// D-105: what the owner of a rejected description reads; never the model's own reason.
export const CONTENT_CATEGORY_MESSAGES: Record<ContentCategory, string> = {
  get VULGAR() {
    return t`Zawiera wulgarne słowa.`;
  },
  get SEXUAL() {
    return t`Zawiera treści o charakterze seksualnym.`;
  },
  get HATE() {
    return t`Wyklucza albo obraża ludzi ze względu na to, kim są.`;
  },
  get HARASSMENT() {
    return t`Obraża innych graczy.`;
  },
  get VIOLENCE() {
    return t`Zawiera groźby albo przemoc.`;
  },
  get CONTACT() {
    return t`Zawiera dane kontaktowe. Do kontaktu służą wiadomości w aplikacji.`;
  },
  get ADVERTISING() {
    return t`Zawiera reklamę.`;
  },
  get OTHER() {
    return t`Narusza zasady aplikacji.`;
  },
};

// D-105: a photo has no words of its own; the rest reads the same as for a description.
export const photoRejectionMessage = (category: ContentCategory) =>
  category === "VULGAR"
    ? t`Zawiera wulgarne gesty albo napisy.`
    : CONTENT_CATEGORY_MESSAGES[category];
