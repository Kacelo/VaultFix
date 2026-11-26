import { prisma } from "@/lib/prisma";
import { sendEmail } from "./send";
import {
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
