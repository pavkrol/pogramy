interface OtherPlayer {
  displayName: string;
  isDeleted: boolean;
  isUnavailable: boolean;
}

// D-081, D-086: a closed account keeps its conversation under a neutral name.
export const otherPlayerName = ({ displayName, isDeleted, isUnavailable }: OtherPlayer) => {
  if (isDeleted) {
    return "Usunięte konto";
  }
  return isUnavailable ? "Konto niedostępne" : displayName;
};

interface ClosedConversation {
  isBlockedByMe: boolean;
}

// D-086: only the player who blocked learns why; the other one gets the neutral note (D-046).
export const closedNote = ({ isBlockedByMe }: ClosedConversation) =>
  isBlockedByMe
    ? "Ten gracz jest zablokowany, więc nie można już pisać w tej rozmowie."
    : "W tej rozmowie nie można już pisać.";
