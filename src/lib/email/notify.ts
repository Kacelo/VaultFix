import { prisma } from "@/lib/prisma";
import { sendEmail } from "./send";
import {
  faultLoggedEmail,
  jobAssignedEmail,
  jobStatusEmail,
  type NotifiableStatus,
} from "./templates";

/**
 * Notifications raised by job activity.
 *
 * These load their own data rather than taking it from the caller, so the
 * actions that trigger them do not have to widen their `select` to carry
 * fields they never use themselves.
 *
 * Call them inside `after()` — they are a side effect of a mutation that has
 * already committed. Like `sendEmail`, none of them throws: a failure here
 * must not turn a successful assignment into an error on someone's screen.
 */

/** Everything a message needs about the job, in one query. */
const JOB_FOR_EMAIL = {
  id: true,
  status: true,
  client: { select: { name: true, email: true } },
  electrician: { select: { user: { select: { name: true, email: true } } } },
  fault: {
    select: {
      ref: true,
      description: true,
      priority: true,
      address: true,
      location: { select: { building: true, room: true } },
    },
  },
} as const;

type FaultForEmail = {
  address: string | null;
  location: { building: string; room: string } | null;
};

/** "Block A · Classroom 5", a street address, or null when neither is known. */
function describeWhere(fault: FaultForEmail): string | null {
  if (fault.location) {
    return `${fault.location.building} · ${fault.location.room}`;
  }
  return fault.address ?? null;
}

/** `CRITICAL` -> `Critical`, for a subject line a person has to read. */
function readablePriority(priority: string): string {
  return priority.charAt(0) + priority.slice(1).toLowerCase();
}

/** Tells the newly assigned electrician that they have work waiting. */
export async function notifyJobAssigned(
  jobId: string,
  baseUrl: string
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: JOB_FOR_EMAIL,
    });

    const to = job?.electrician.user.email;
    if (!job || !to) {
      console.warn(`[notify] No electrician email for job ${jobId}.`);
      return;
    }

    await sendEmail(
      jobAssignedEmail(to, {
        electricianName: job.electrician.user.name,
        faultRef: job.fault.ref,
        faultDescription: job.fault.description,
        where: describeWhere(job.fault),
        priority: readablePriority(job.fault.priority),
        clientName: job.client.name,
        dashboardUrl: `${baseUrl}/dashboard`,
      })
    );
  } catch (err) {
    console.error(`[notify] job-assigned failed for ${jobId}:`, err);
  }
}

/**
 * Tells the client their call-out has moved on.
 *
 * Only the electrician or an admin can reach these three statuses, so the
 * client is never told about something they did themselves.
 */
export async function notifyJobStatusChanged(
  jobId: string,
  status: NotifiableStatus,
  baseUrl: string
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: JOB_FOR_EMAIL,
    });

    const to = job?.client.email;
    if (!job || !to) {
      console.warn(`[notify] No client email for job ${jobId}.`);
      return;
    }

    await sendEmail(
      jobStatusEmail(to, {
        clientName: job.client.name,
        electricianName: job.electrician.user.name,
        faultRef: job.fault.ref,
        faultDescription: job.fault.description,
        where: describeWhere(job.fault),
        status,
        dashboardUrl: `${baseUrl}/dashboard`,
      })
    );
  } catch (err) {
    console.error(`[notify] job-status failed for ${jobId}:`, err);
  }
}

/**
 * Who hears about every fault, regardless of which organisation it belongs to.
 *
 * Deliberately a single configured address rather than "every ADMIN": the
 * request was for one named person to be copied, and admins are granted for
 * all sorts of reasons. Mailing the whole role would quietly widen as
 * administrators are added — including to people who never agreed to receive
 * operational traffic.
 *
 * An environment variable rather than a constant so the address can change
 * without a deploy, and so a real person's inbox is not committed to git.
 * Unset simply means nobody is copied, which is the right default for a fresh
 * environment and for tests.
 */
function platformAlertRecipient(): string | null {
  return process.env.FAULT_ALERT_EMAIL?.trim() || null;
}

/**
 * Tells an organisation's owners and managers — and the configured platform
 * address — that a fault has been logged.
 *
 * MEMBERs are excluded on purpose. Everyone in an organisation can already
 * see its faults on the dashboard; being emailed about each one is a
 * different thing, and it is the people who can actually assign an
 * electrician who need to know.
 *
 * Recipients are deduplicated by address because the same person can be both
 * the configured platform recipient and a manager of the organisation, and
 * receiving the message twice reads like a bug.
 */
export async function notifyFaultLogged(
  faultId: string,
  baseUrl: string
): Promise<void> {
  try {
    const fault = await prisma.faultReport.findUnique({
      where: { id: faultId },
      select: {
        ref: true,
        description: true,
        priority: true,
        address: true,
        reporterName: true,
        location: { select: { building: true, room: true } },
        reporter: { select: { name: true } },
        organisation: {
          select: {
            name: true,
            memberships: {
              where: { role: { in: ["OWNER", "MANAGER"] } },
              select: { user: { select: { name: true, email: true } } },
            },
          },
        },
      },
    });

    if (!fault) {
      console.warn(`[notify] No fault ${faultId} to announce.`);
      return;
    }

    // An anonymous QR scan has no account and may not have typed a name.
    const reportedBy =
      fault.reporter?.name ?? fault.reporterName ?? "Anonymous (QR scan)";

    const recipients = new Map<string, string>();

    for (const m of fault.organisation?.memberships ?? []) {
      if (m.user.email) recipients.set(m.user.email.toLowerCase(), m.user.name);
    }

    const alert = platformAlertRecipient();
    // `setdefault` semantics: a manager's real name beats the generic label.
    if (alert && !recipients.has(alert.toLowerCase())) {
      recipients.set(alert.toLowerCase(), "FaultFx");
    }

    if (recipients.size === 0) {
      console.info(`[notify] Fault ${fault.ref} has nobody to notify.`);
      return;
    }

    const common = {
      faultRef: fault.ref,
      faultDescription: fault.description,
      where: describeWhere(fault),
      priority: readablePriority(fault.priority),
      reportedBy,
      organisationName: fault.organisation?.name ?? null,
      dashboardUrl: `${baseUrl}/dashboard`,
    };

    // Sequential rather than Promise.all: these run inside `after()`, where a
    // burst of parallel requests buys nothing and a single provider rate limit
    // would fail several messages at once instead of one.
    for (const [email, name] of recipients) {
      await sendEmail(faultLoggedEmail(email, { ...common, recipientName: name }));
    }
  } catch (err) {
    console.error(`[notify] fault-logged failed for ${faultId}:`, err);
  }
}
