import type { OutgoingEmail } from "./send";

/**
 * Message bodies.
 *
 * Every template returns BOTH an HTML and a plain-text rendering of the same
 * message. They are written side by side on purpose: when only the HTML is
 * maintained the text version drifts into uselessness, and the text version
 * is what a cheap Android mail client and a spam filter actually read.
 *
 * Styling is inline and deliberately plain. Mail clients strip <style> blocks,
 * ignore CSS custom properties and resize fonts, so this aims at legible
 * rather than branded.
 */

const TEAL = "#0d9488";
const INK = "#14201f";
const MUTED = "#566a67";
const BORDER = "#dde4e3";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Shared chrome: heading, body paragraphs, one call to action, sign-off. */
function layout(parts: {
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footnote?: string;
}): string {
  const paragraphs = parts.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${INK}">${p}</p>`
    )
    .join("");

  const cta = parts.cta
    ? `<p style="margin:24px 0 0">
         <a href="${escapeHtml(parts.cta.url)}"
            style="display:inline-block;background:${TEAL};color:#ffffff;text-decoration:none;
                   font-weight:600;font-size:15px;padding:11px 20px;border-radius:7px">
           ${escapeHtml(parts.cta.label)}
         </a>
       </p>`
    : "";

  const footnote = parts.footnote
    ? `<p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:${MUTED}">${parts.footnote}</p>`
    : "";

  return `<div style="margin:0;padding:24px;background:#f6f8f8;
                      font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid ${BORDER};
              border-radius:12px;padding:28px 26px">
    <div style="font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;
                color:${TEAL};margin-bottom:14px">FaultFx</div>
    <h1 style="margin:0 0 16px;font-size:20px;line-height:1.25;color:${INK};font-weight:700">
      ${escapeHtml(parts.heading)}
    </h1>
    ${paragraphs}
    ${cta}
    ${footnote}
  </div>
  <p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:${MUTED};text-align:center">
    FaultFx — electrical fault reporting and dispatch, Namibia.
  </p>
</div>`;
}

export type JobAssignedInput = {
  electricianName: string;
  faultRef: string;
  faultDescription: string;
  /** "Block A · Classroom 5", a street address, or null when neither is known. */
  where: string | null;
  priority: string;
  clientName: string;
  dashboardUrl: string;
};

export function jobAssignedEmail(
  to: string,
  input: JobAssignedInput
): OutgoingEmail {
  const where = input.where ?? "Location not specified";
  const firstName = input.electricianName.split(" ")[0];

  return {
    to,
    // The priority belongs in the subject: it is the one thing that decides
    // whether this is read now or after lunch.
    subject: `${input.priority} call-out — ${where} (${input.faultRef})`,
    html: layout({
      heading: "You've been assigned a call-out",
      paragraphs: [
        `Hi ${escapeHtml(firstName)}, a fault has been assigned to you.`,
        `<strong>Where:</strong> ${escapeHtml(where)}<br>
         <strong>Priority:</strong> ${escapeHtml(input.priority)}<br>
         <strong>Reference:</strong> ${escapeHtml(input.faultRef)}<br>
         <strong>Reported by:</strong> ${escapeHtml(input.clientName)}`,
        `<strong>The fault:</strong><br>${escapeHtml(input.faultDescription)}`,
      ],
      cta: { label: "Open your dashboard", url: input.dashboardUrl },
      footnote:
        "Accept the job on your dashboard so the client knows it has been picked up.",
    }),
    text: [
      `You've been assigned a call-out.`,
      ``,
      `Hi ${firstName}, a fault has been assigned to you.`,
      ``,
      `Where:        ${where}`,
      `Priority:     ${input.priority}`,
      `Reference:    ${input.faultRef}`,
      `Reported by:  ${input.clientName}`,
      ``,
      `The fault:`,
      input.faultDescription,
      ``,
      `Open your dashboard: ${input.dashboardUrl}`,
      ``,
      `Accept the job on your dashboard so the client knows it has been picked up.`,
      ``,
      `FaultFx — electrical fault reporting and dispatch, Namibia.`,
    ].join("\n"),
  };
}

/** Only the statuses a client is told about. */
export type NotifiableStatus = "ACCEPTED" | "IN_PROGRESS" | "COMPLETED";

const STATUS_COPY: Record<
  NotifiableStatus,
  { subject: string; heading: string; line: string; footnote?: string }
> = {
  ACCEPTED: {
    subject: "accepted",
    heading: "Your call-out has been accepted",
    line: "has accepted the job and will be in touch about timing.",
  },
  IN_PROGRESS: {
    subject: "started",
    heading: "Work has started on your fault",
    line: "has started work on this fault.",
  },
  COMPLETED: {
    subject: "completed",
    heading: "Your fault has been resolved",
    line: "has marked this job complete.",
    footnote:
      "If a receipt is issued for this work, it will appear on your dashboard for signing.",
  },
};

export type JobStatusInput = {
  clientName: string;
  electricianName: string;
  faultRef: string;
  faultDescription: string;
  where: string | null;
  status: NotifiableStatus;
  dashboardUrl: string;
};

export function jobStatusEmail(
  to: string,
  input: JobStatusInput
): OutgoingEmail {
  const copy = STATUS_COPY[input.status];
  const where = input.where ?? "Location not specified";
  const firstName = input.clientName.split(" ")[0];

  return {
    to,
    subject: `Call-out ${copy.subject} — ${where} (${input.faultRef})`,
    html: layout({
      heading: copy.heading,
      paragraphs: [
        `Hi ${escapeHtml(firstName)}, ${escapeHtml(input.electricianName)} ${copy.line}`,
        `<strong>Where:</strong> ${escapeHtml(where)}<br>
         <strong>Reference:</strong> ${escapeHtml(input.faultRef)}`,
        `<strong>The fault:</strong><br>${escapeHtml(input.faultDescription)}`,
      ],
      cta: { label: "View on your dashboard", url: input.dashboardUrl },
      footnote: copy.footnote,
    }),
    text: [
      copy.heading + ".",
      ``,
      `Hi ${firstName}, ${input.electricianName} ${copy.line}`,
      ``,
      `Where:      ${where}`,
      `Reference:  ${input.faultRef}`,
      ``,
      `The fault:`,
      input.faultDescription,
      ``,
      `View on your dashboard: ${input.dashboardUrl}`,
      ...(copy.footnote ? ["", copy.footnote] : []),
      ``,
      `FaultFx — electrical fault reporting and dispatch, Namibia.`,
    ].join("\n"),
  };
}

export type FaultLoggedInput = {
  /** First name is used in the greeting; the full name is never shown. */
  recipientName: string;
  faultRef: string;
  faultDescription: string;
  where: string | null;
  priority: string;
  /** Who reported it. Anonymous QR scans have no account, hence the fallback. */
  reportedBy: string;
  /** The owning organisation, or null for a personal or unowned report. */
  organisationName: string | null;
  dashboardUrl: string;
};

/**
 * Tells an organisation's owners and managers that a fault has been logged
 * against one of their buildings.
 *
 * Unlike the job emails this one goes to several people at once, so it is
 * written to make sense to a reader who did not report the fault and may not
 * know who did — the reporter is named in the body rather than assumed.
 */
export function faultLoggedEmail(
  to: string,
  input: FaultLoggedInput
): OutgoingEmail {
  const where = input.where ?? "Location not specified";
  const firstName = input.recipientName.split(" ")[0];
  const org = input.organisationName;

  return {
    // Priority leads, as in jobAssignedEmail: it is what decides whether this
    // is read now or after lunch.
    subject: `${input.priority} fault logged — ${where} (${input.faultRef})`,
    to,
    html: layout({
      heading: "A fault has been logged",
      paragraphs: [
        org
          ? `Hi ${escapeHtml(firstName)}, a new fault has been reported at ${escapeHtml(org)}.`
          : `Hi ${escapeHtml(firstName)}, a new fault has been reported.`,
        `<strong>Where:</strong> ${escapeHtml(where)}<br>
         <strong>Priority:</strong> ${escapeHtml(input.priority)}<br>
         <strong>Reference:</strong> ${escapeHtml(input.faultRef)}<br>
         <strong>Reported by:</strong> ${escapeHtml(input.reportedBy)}`,
        `<strong>The fault:</strong><br>${escapeHtml(input.faultDescription)}`,
      ],
      cta: { label: "Open your dashboard", url: input.dashboardUrl },
      footnote:
        "Assign an electrician from your dashboard to get this picked up.",
    }),
    text: [
      `A fault has been logged.`,
      ``,
      org
        ? `Hi ${firstName}, a new fault has been reported at ${org}.`
        : `Hi ${firstName}, a new fault has been reported.`,
      ``,
      `Where:        ${where}`,
      `Priority:     ${input.priority}`,
      `Reference:    ${input.faultRef}`,
      `Reported by:  ${input.reportedBy}`,
      ``,
      `The fault:`,
      input.faultDescription,
      ``,
      `Open your dashboard: ${input.dashboardUrl}`,
      ``,
      `Assign an electrician from your dashboard to get this picked up.`,
      ``,
      `FaultFx — electrical fault reporting and dispatch, Namibia.`,
    ].join("\n"),
  };
}
