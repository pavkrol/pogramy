import emptyWeek from "@pogramy/assets/images/E1.svg";
import emptyWeekDark from "@pogramy/assets/images/E1-dark.svg";
import noInvitations from "@pogramy/assets/images/E2.svg";
import noInvitationsDark from "@pogramy/assets/images/E2-dark.svg";
import noMessages from "@pogramy/assets/images/E3.svg";
import noNotifications from "@pogramy/assets/images/E4.svg";
import noMatches from "@pogramy/assets/images/E5.svg";
import pickDay from "@pogramy/assets/images/E6.svg";
import welcome from "@pogramy/assets/images/O1.svg";
import aboutYou from "@pogramy/assets/images/O2.svg";
import clubs from "@pogramy/assets/images/O3.svg";
import level from "@pogramy/assets/images/O4.svg";
import onboardingDone from "@pogramy/assets/images/O5.svg";
import confirmed from "@pogramy/assets/images/S1.svg";
import linkSent from "@pogramy/assets/images/S2.svg";
import accountDeleted from "@pogramy/assets/images/S7.svg";

import { cn } from "@/shared/lib/utils";

export type ImageName =
  | "emptyWeek"
  | "noInvitations"
  | "noMessages"
  | "noNotifications"
  | "noMatches"
  | "pickDay"
  | "welcome"
  | "aboutYou"
  | "level"
  | "clubs"
  | "onboardingDone"
  | "confirmed"
  | "linkSent"
  | "accountDeleted";

const IMAGES: Record<ImageName, { light: string; dark?: string }> = {
  emptyWeek: { light: emptyWeek, dark: emptyWeekDark },
  noInvitations: { light: noInvitations, dark: noInvitationsDark },
  noMessages: { light: noMessages },
  noNotifications: { light: noNotifications },
  noMatches: { light: noMatches },
  pickDay: { light: pickDay },
  welcome: { light: welcome },
  aboutYou: { light: aboutYou },
  level: { light: level },
  clubs: { light: clubs },
  onboardingDone: { light: onboardingDone },
  confirmed: { light: confirmed },
  linkSent: { light: linkSent },
  accountDeleted: { light: accountDeleted },
};

export const Image = ({ name, className }: { name: ImageName; className?: string }) => {
  const { light, dark } = IMAGES[name];
  return (
    <>
      <img src={light} alt="" className={cn(className, dark && "dark:hidden")} />
      {dark && <img src={dark} alt="" className={cn(className, "hidden dark:block")} />}
    </>
  );
};
