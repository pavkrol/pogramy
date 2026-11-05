import { formatEventTime } from "@/shared/lib/event-time";
import { Tooltip } from "@/shared/ui/tooltip";

// D-087: a relative time keeps its full date in the tooltip; the time of opening the page counts.
export const EventTime = ({ instant, className }: { instant: string; className?: string }) => {
  const { label, full, isRelative } = formatEventTime(instant);
  const time = (
    <time dateTime={instant} className={className}>
      {label}
    </time>
  );
  return isRelative ? <Tooltip label={full}>{time}</Tooltip> : time;
};
