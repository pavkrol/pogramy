import { DayPills } from "@/shared/components/day-pills";
import { groupByHours, weekdaysLabel, type WeeklyWindow } from "@/shared/lib/recurring";
import { formatRange } from "@/shared/lib/time";

// D-068: one line per group of days with identical hours; on desktop the hours follow the days.
export const RecurringWindows = ({ windows }: { windows: WeeklyWindow[] }) => (
  <ul className="flex flex-col gap-2">
    {groupByHours(windows).map((group) => (
      <li
        key={`${group.start}-${group.end}`}
        className="flex items-center justify-between gap-3 lg:justify-start lg:gap-4"
      >
        <span className="sr-only">{weekdaysLabel(group.weekdays)}</span>
        <DayPills weekdays={group.weekdays} />
        <span className="text-body-sm font-bold whitespace-nowrap tabular-nums">
          {formatRange(group.start, group.end)}
        </span>
      </li>
    ))}
  </ul>
);
