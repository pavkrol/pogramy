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

import { useImageLoad } from "@/shared/hooks/use-image-load";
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

interface Illustration {
  light: string;
  dark?: string;
  // From the SVG's viewBox: the space is reserved before the file arrives.
  width: number;
  height: number;
}

const IMAGES: Record<ImageName, Illustration> = {
  emptyWeek: { light: emptyWeek, dark: emptyWeekDark, width: 1181, height: 552 },
  noInvitations: { light: noInvitations, dark: noInvitationsDark, width: 940, height: 918 },
  noMessages: { light: noMessages, width: 939, height: 696 },
  noNotifications: { light: noNotifications, width: 661, height: 692 },
  noMatches: { light: noMatches, width: 920, height: 889 },
  pickDay: { light: pickDay, width: 551, height: 729 },
  welcome: { light: welcome, width: 1200, height: 896 },
  aboutYou: { light: aboutYou, width: 1200, height: 896 },
  level: { light: level, width: 1200, height: 896 },
  clubs: { light: clubs, width: 1200, height: 896 },
  onboardingDone: { light: onboardingDone, width: 1152, height: 928 },
  confirmed: { light: confirmed, width: 1024, height: 1024 },
  linkSent: { light: linkSent, width: 1024, height: 1024 },
  accountDeleted: { light: accountDeleted, width: 1024, height: 1024 },
};

interface IllustrationImageProps {
  src: string;
  width: number;
  height: number;
  className?: string;
}

const IllustrationImage = ({ src, width, height, className }: IllustrationImageProps) => {
  const { isLoaded, hasFailed, ref, onLoad, onError } = useImageLoad(src);
  return (
    <img
      ref={ref}
      src={src}
      alt=""
      width={width}
      height={height}
      onLoad={onLoad}
      onError={onError}
      className={cn(
        className,
        !isLoaded &&
          !hasFailed &&
          "animate-pulse rounded-lg bg-skeleton motion-reduce:animate-none",
      )}
    />
  );
};

export const Image = ({ name, className }: { name: ImageName; className?: string }) => {
  const { light, dark, width, height } = IMAGES[name];
  return (
    <>
      <IllustrationImage
        src={light}
        width={width}
        height={height}
        className={cn(className, dark && "dark:hidden")}
      />
      {dark && (
        <IllustrationImage
          src={dark}
          width={width}
          height={height}
          className={cn(className, "hidden dark:block")}
        />
      )}
    </>
  );
};
