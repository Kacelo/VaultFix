import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | FaultFx",
  description:
    "What FaultFx collects, why, who processes it, and how to get it corrected or deleted.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      effective="1 December 2026"
      intro="FaultFx records electrical faults, dispatches the electricians who fix them, and keeps the paperwork that follows. Doing that means holding information about the people on both sides of the job. This page sets out exactly what we hold, why we hold it, and what you can ask us to do with it."
      sections={[
        {
          heading: "What we collect",
          body: [
            "We only collect what the service needs to work. There is no advertising network, no tracking pixel and no third-party analytics on this site.",
          ],
          bullets: [
            "Account details: your name, email address, and your phone number if you give us one.",
            "Electrician details: if you register as an electrician, your NTA registration number, wireman's licence number, specialisation, service area, call-out fee and the description you write about yourself.",
            "Fault reports: what you describe as wrong, the building and room it concerns, the address, and the priority assigned to it.",
            "Job records: who was assigned, when work started and finished, and the notes attached to it.",
            "Receipts: the line items, totals in Namibian dollars, and the signatures confirming the work.",
            "Certificates: the inspection details and the signature of the registered person who issued them.",
            "Reviews: the rating and comment you leave about an electrician.",
          ],
        },
        {
          heading: "Why we hold it",
          body: [
            "Account and contact details identify you and let us send the notifications the service runs on — a fault assigned to you, a job completed, a password reset you requested.",
            "Electrician registration details exist so clients can see who is qualified. Licence and registration numbers are shown to clients choosing an electrician; that visibility is the point of entering them.",
            "Fault, job, receipt and certificate records are the operational and compliance history of the work. A certificate in particular is a record of an inspection, and is kept so it can be produced later.",
          ],
        },
        {
          heading: "Who can see it",
          body: [
            "Access follows the job. A client sees the faults, jobs, receipts and certificates belonging to them or to their organisation. An electrician sees the jobs assigned to them and their own profile and certificates. Administrators can see platform records in order to run the service.",
            "An electrician's public profile — name, specialisation, service area, call-out fee, rating and verification status — is visible to anyone looking for an electrician. Your email address and phone number are not published there.",
            "We do not sell your information, and we do not share it with anyone for marketing.",
          ],
        },
        {
          heading: "Who processes it for us",
          body: [
            "FaultFx runs on third-party infrastructure. These providers process data on our instructions in order to deliver the service:",
          ],
          bullets: [
            "Supabase — authentication and the database. Data is stored in the EU (Frankfurt) region.",
            "Vercel — application hosting and delivery.",
            "Resend — delivery of transactional email such as notifications and password resets.",
          ],
        },
        {
          heading: "How long we keep it",
          body: [
            "Account records are kept while your account is open. Fault, job, receipt and certificate records are kept for as long as they may be needed as a record of the work — certificates in particular are compliance documents and are retained accordingly, including after an account closes.",
            "If you ask us to delete your account, we remove your profile and contact details. Records of work already carried out may be retained in a form that no longer identifies you, where there is a legitimate reason to keep them.",
          ],
        },
        {
          heading: "Keeping it secure",
          body: [
            "Connections to FaultFx are encrypted in transit. Passwords are never stored by us in a readable form — authentication is handled by Supabase, which stores only a hash. Access to records is checked on the server on every request, not merely hidden in the interface.",
            "No system is perfectly secure. If we become aware of a breach affecting your information, we will tell you.",
          ],
        },
        {
          heading: "Your choices",
          body: [
            "You can ask us for a copy of what we hold about you, ask us to correct anything that is wrong, or ask us to delete your account. Write to support@faultfx.com and we will respond.",
            "You can change your own name, phone number and electrician profile details from within the application at any time.",
          ],
        },
        {
          heading: "Changes to this policy",
          body: [
            "If we change this policy in a way that materially affects you, we will update the effective date above and tell account holders by email.",
          ],
        },
        {
          heading: "Contact",
          body: [
            "Questions about this policy, or about information we hold: support@faultfx.com.",
          ],
        },
      ]}
    />
  );
}
