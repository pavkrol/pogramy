const WARSAW = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Warsaw",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const warsawParts = (instant: Date) => {
  const parts = WARSAW.formatToParts(instant);
  const text = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(text(type));
  return {
    date: `${text("year")}-${text("month")}-${text("day")}`,
    minute: part("hour") * 60 + part("minute"),
    utcOfLocal: Date.UTC(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute"),
    ),
  };
};

// Local wall-clock time in Warsaw (date + minutes from midnight) as a UTC instant.
export const warsawInstant = (date: string, minute: number): Date => {
  const naive = new Date(`${date}T00:00:00Z`);
  naive.setUTCMinutes(minute);
  const offset = warsawParts(naive).utcOfLocal - naive.getTime();
  return new Date(naive.getTime() - offset);
};

export const warsawNow = (now = new Date()) => {
  const { date, minute } = warsawParts(now);
  return { date, minute };
};
