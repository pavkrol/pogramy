import type { Db } from "../db.js";
import type { EmailSender } from "../email/email.js";
import { newReportsEmail } from "./emails.js";

// D-087: at most one email an hour to every admin, only when new reports came in.
export const notifyAdminsOfReports = async (db: Db, email: EmailSender, webUrl: string) => {
  const reports = await db.report.findMany({
    where: { adminsNotifiedAt: null, reporter: { isDemo: false } },
    select: { id: true },
  });
  if (reports.length === 0) {
    return 0;
  }
  const admins = await db.player.findMany({
    where: { role: "ADMIN", suspendedAt: null, deletedAt: null },
    select: { email: true },
  });
  for (const admin of admins) {
    await email.send(newReportsEmail(admin.email, reports.length, webUrl));
  }
  await db.report.updateMany({
    where: { id: { in: reports.map((report) => report.id) } },
    data: { adminsNotifiedAt: new Date() },
  });
  return reports.length;
};
