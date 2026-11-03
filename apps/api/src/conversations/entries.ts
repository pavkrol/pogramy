import type { Invitation, Message } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";

export type Entry = Message | Invitation;

interface Positioned {
  id: string;
  createdAt: Date;
}

const SEPARATOR = "_";

// A position in the merged stream of messages and invitations: creation time, then id.
export const entryCursor = ({ createdAt, id }: Positioned) =>
  `${createdAt.toISOString()}${SEPARATOR}${id}`;

export const decodeCursor = (cursor: string) => {
  const [time, id] = cursor.split(SEPARATOR);
  const createdAt = new Date(time ?? "");
  if (!id || Number.isNaN(createdAt.getTime())) {
    throw new DomainError("VALIDATION_FAILED", "Invalid cursor", {
      fields: [{ path: "cursor", message: "Invalid cursor" }],
    });
  }
  return { createdAt, id };
};

const newerFirst = (a: Positioned, b: Positioned) =>
  b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);

export const mergeNewestFirst = <T extends Positioned>(...lists: T[][]) =>
  lists.flat().sort(newerFirst);

export const isInvitationEntry = (entry: Entry): entry is Invitation => "inviterId" in entry;
