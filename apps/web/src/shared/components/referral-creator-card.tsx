import type { ReferralCreator } from "@/api/referrals/queries";
import { Avatar } from "@/shared/components/avatar";
import { playerMeta } from "@/shared/lib/player";

// REF-03, REF-04: only the public profile of the link's creator (SR-PRIV-04).
export const ReferralCreatorCard = ({ creator }: { creator: ReferralCreator }) => (
  <div className="flex w-full items-center gap-3 rounded-lg bg-card p-4 text-left shadow-card">
    <Avatar src={creator.photo?.thumbnailUrl} className="size-11" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-body-lg">{creator.displayName}</span>
      <span className="text-body-sm text-muted-foreground">{playerMeta(creator)}</span>
    </span>
  </div>
);
