import { MAX_NO_SHOW_DISPUTES } from "@pogramy/validation";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Ban, ChevronLeft, Eye, Flag, FlagOff, LoaderCircle } from "lucide-react";
import { type ReactNode, useState } from "react";

import { useSetNoShowDisputesBlocked } from "@/api/admin/mutations";
import { type AdminReport, adminReportQuery, reportConversationQuery } from "@/api/admin/queries";
import { Avatar } from "@/shared/components/avatar";
import { EventTime } from "@/shared/components/event-time";
import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { REPORT_CATEGORY_LABELS } from "@/shared/lib/report-categories";
import { formatRange } from "@/shared/lib/time";
import { showToast } from "@/shared/lib/toasts";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";
import { ErrorState } from "@/shared/ui/error-state";

import { AdminShell } from "../components/admin-shell";
import { DecisionDialog } from "../components/decision-dialog";
import { SuspendDialog } from "../components/suspend-dialog";
import { TextBlock } from "../components/text-block";
import { REPORT_STATUS, reportReason } from "../lib/labels";

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex justify-between gap-4 border-t border-border py-3">
    <dt className="text-body text-muted-foreground">{label}</dt>
    <dd className="text-right text-body font-bold">{children}</dd>
  </div>
);

const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <section className={cn("rounded-lg bg-card p-4.5 shadow-card", className)}>{children}</section>
);

interface ConversationCopyProps {
  reportId: string;
  reportedId: string;
  count: number;
  emptyText: string;
}

const ConversationCopy = ({ reportId, reportedId, count, emptyText }: ConversationCopyProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const conversation = useQuery(reportConversationQuery(reportId, isOpen));
  const { data: messages } = conversation;
  const hasFailed = conversation.isError && messages === undefined;
  return (
    <Card className="flex min-w-0 flex-1 flex-col gap-3.5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-body-lg font-extrabold">Kopia rozmowy</h2>
        <span className="text-caption text-muted-foreground">
          Otwarcie zapisuje się w dzienniku
        </span>
      </div>
      {count === 0 && <p className="text-body text-muted-foreground">{emptyText}</p>}
      {count > 0 && messages === undefined && !hasFailed && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-10">
          <span className="text-body text-muted-foreground">Wiadomości: {count}</span>
          <Button variant="ghost" disabled={isOpen} onClick={() => setIsOpen(true)}>
            {isOpen ? <LoaderCircle className="animate-spin" aria-hidden /> : <Eye aria-hidden />}
            Pokaż kopię rozmowy
          </Button>
        </div>
      )}
      {hasFailed && (
        <ErrorState
          message="Nie udało się wczytać rozmowy."
          isRetrying={conversation.isFetching}
          onRetry={() => void conversation.refetch()}
          className="flex-1 justify-center py-10"
        />
      )}
      {messages && (
        <ol className="flex flex-col gap-2.5">
          {messages.map((message) => {
            const isOther = message.author.id !== reportedId;
            return (
              <li
                key={`${message.author.id}-${message.createdAt}`}
                className={cn("flex flex-col gap-0.5", isOther ? "items-end" : "items-start")}
              >
                <span className="text-caption font-bold text-muted-foreground">
                  {message.author.displayName} · <EventTime instant={message.createdAt} />
                </span>
                <span
                  className={cn(
                    "max-w-75 rounded-md px-3 py-2 text-body-sm whitespace-pre-line",
                    isOther ? "bg-selected" : "border border-border bg-card",
                    message.body === null && "text-muted-foreground italic",
                  )}
                >
                  {message.body ?? "Wiadomość usunięta"}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
};

const gameLabel = (game: { slotStart: string; slotEnd: string; club: { name: string } }) => {
  const start = toWarsawTime(game.slotStart);
  const end = toWarsawTime(game.slotEnd);
  return `${formatShortDay(start.date).toLowerCase()}, ${formatRange(start.minute, end.minute)} · ${game.club.name}`;
};

interface DisputeHistoryProps {
  reportId: string;
  reporter: AdminReport["reporter"] & { displayName: string };
}

// D-092: the reporter's own record; the admin can turn their disputes off from here.
const DisputeHistory = ({ reportId, reporter }: DisputeHistoryProps) => {
  const setBlocked = useSetNoShowDisputesBlocked();
  const earlier = reporter.noShowDisputes.filter((entry) => entry.id !== reportId).length;
  const isBlocked = reporter.areNoShowDisputesBlocked;
  return (
    <Card className="flex flex-col gap-2.5">
      <h2 className="text-body-lg font-extrabold">Zgłaszający: {reporter.displayName}</h2>
      <div className="flex justify-between text-body-sm">
        <span>Frekwencja</span>
        <span className="font-bold tabular-nums">
          {reporter.attendance.attended}/{reporter.attendance.rated}
        </span>
      </div>
      <div className="flex justify-between text-body-sm">
        <span>Spory o nieobecność w ciągu 30 dni</span>
        <span className="font-bold tabular-nums">
          {reporter.recentNoShowDisputes} z {MAX_NO_SHOW_DISPUTES}
        </span>
      </div>
      <div className="flex justify-between text-body-sm">
        <span>Wcześniejsze spory o nieobecność</span>
        <span className="font-bold">{earlier || "brak"}</span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        disabled={setBlocked.isPending}
        onClick={() =>
          setBlocked.mutate(
            { playerId: reporter.id, isBlocked: !isBlocked },
            {
              onSuccess: () =>
                showToast({
                  tone: "success",
                  title: isBlocked ? "Spory odblokowane" : "Spory zablokowane",
                }),
            },
          )
        }
      >
        {isBlocked ? <Flag aria-hidden /> : <FlagOff aria-hidden />}
        {isBlocked ? "Odblokuj spory o nieobecność" : "Zablokuj spory o nieobecność"}
      </Button>
    </Card>
  );
};

// ADM-03, D-087, D-092: the decision, or a suspension that confirms the report too.
export const ReportPage = ({ reportId }: { reportId: string }) => {
  const { data: report } = useSuspenseQuery(adminReportQuery(reportId));
  const [dialog, setDialog] = useState<"confirm" | "reject" | "suspend" | null>(null);
  const status = REPORT_STATUS[report.status];
  const reason = reportReason(report);
  const isDispute = report.type === "NO_SHOW_DISPUTE";
  const game = report.attendanceCheck?.invitation;
  const history = report.reported.reportsAgainst.filter((entry) => entry.id !== report.id);
  const isOpen = report.status === "OPEN";

  return (
    <AdminShell>
      <div className="flex items-center gap-3">
        <Link
          to="/admin/reports"
          aria-label="Wróć do zgłoszeń"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "-ml-2.5 lg:ml-0",
          })}
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <h1 className="text-title-2">Zgłoszenie</h1>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <div className="flex items-start gap-5">
        <div className="flex w-110 shrink-0 flex-col gap-3">
          <Card>
            <div className="flex items-center justify-between pb-3.5">
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar className="size-8" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-body font-bold">
                    {report.reported.displayName}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {report.reported.email}
                  </span>
                </span>
              </span>
              {report.reported.status === "ACTIVE" && (
                <Link
                  to="/players/$playerId"
                  params={{ playerId: report.reported.id }}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  <Eye aria-hidden />
                  Profil
                </Link>
              )}
            </div>
            <dl>
              <Row label="Powód">{reason}</Row>
              {game && <Row label="Mecz">{gameLabel(game)}</Row>}
              <Row label="Zgłaszający">
                {report.reporter.displayName} · {report.reporter.email}
              </Row>
              <Row label="Data">
                <EventTime instant={report.createdAt} />
              </Row>
            </dl>
            {report.body && (
              <div className="border-t border-border pt-3">
                <TextBlock label="Opis">{report.body}</TextBlock>
              </div>
            )}
          </Card>
          {isDispute ? (
            <DisputeHistory reportId={report.id} reporter={report.reporter} />
          ) : (
            <Card className="flex flex-col gap-2.5">
              <h2 className="text-body-lg font-extrabold">Historia gracza</h2>
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 text-body-sm"
                >
                  <span>
                    {entry.category ? REPORT_CATEGORY_LABELS[entry.category] : "—"} ·{" "}
                    {entry.reporter.displayName}
                  </span>
                  <Badge tone={REPORT_STATUS[entry.status].tone}>
                    {REPORT_STATUS[entry.status].label}
                  </Badge>
                </div>
              ))}
              <div className="flex justify-between text-body-sm">
                <span>Zawieszenia</span>
                <span className="font-bold">{report.reported.suspensionCount || "brak"}</span>
              </div>
            </Card>
          )}
          {isOpen ? (
            <div className="flex gap-2.5">
              <Button variant="secondary" className="flex-1" onClick={() => setDialog("confirm")}>
                {isDispute ? "Unieważnij ocenę" : "Potwierdzone"}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => setDialog("reject")}>
                {isDispute ? "Odrzuć" : "Odrzucone"}
              </Button>
              {!isDispute && report.reported.status === "ACTIVE" && (
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => setDialog("suspend")}
                >
                  <Ban aria-hidden />
                  Zawieś konto
                </Button>
              )}
            </div>
          ) : (
            <Card className="flex flex-col gap-2.5">
              <h2 className="text-body-lg font-extrabold">Decyzja</h2>
              <p className="flex gap-4.5 text-body-sm text-muted-foreground">
                <span>{status.label}</span>
                {report.resolvedAt && <EventTime instant={report.resolvedAt} />}
                {report.resolvedBy && <span>{report.resolvedBy.email}</span>}
              </p>
              {report.adminNote && (
                <TextBlock label="Notatka dla adminów">{report.adminNote}</TextBlock>
              )}
              {report.reporterMessage && (
                <TextBlock label="Wiadomość do zgłaszającego">{report.reporterMessage}</TextBlock>
              )}
            </Card>
          )}
        </div>
        <ConversationCopy
          reportId={report.id}
          reportedId={report.reported.id}
          count={report.conversationMessageCount}
          emptyText={isDispute ? "Gracz nie dołączył kopii rozmowy." : "Zgłoszenie z profilu."}
        />
      </div>
      {(dialog === "confirm" || dialog === "reject") && (
        <DecisionDialog
          reportId={report.id}
          decision={dialog}
          summary={`${report.reported.displayName} · ${reason}`}
          isDispute={isDispute}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "suspend" && (
        <SuspendDialog
          player={report.reported}
          report={{ id: report.id, category: report.category }}
          onClose={() => setDialog(null)}
        />
      )}
    </AdminShell>
  );
};
