import { prisma } from "@/lib/prisma";

/**
 * The numbers on the landing page.
 *
 * These were invented — "500+ Verified Electricians", "2,400+ Faults
 * Resolved", "98% Client Satisfaction" — on a platform that had two verified
 * electricians and no reviews at all. A fabricated satisfaction figure on a
 * public page is a claim, not a placeholder, so these are now counted.
 *
 * Read once a week, not per request: see `revalidate` in app/page.tsx. Four
 * COUNTs are cheap, but the landing page is the most-hit route on the site and
 * there is no reason for it to touch the database to tell a visitor a number
 * that moves a handful of times a month.
 */

/**
 * Below this many reviews, no satisfaction figure is shown at all.
 *
 * "100% satisfaction" from a single review is noise dressed as evidence, and
 * one unhappy customer would swing it to 50%. Five is low, but it is the point
 * where the number starts describing the platform rather than one person's
 * afternoon.
 */
const MIN_REVIEWS_FOR_SATISFACTION = 5;

/** A rating at or above this counts as a satisfied customer. */
const SATISFIED_RATING = 4;

export type LandingStat = { value: string; label: string };

/** A figure plus the number behind it, so the filter can test the value and
 *  not the way it happens to be written. */
type Candidate = LandingStat & { n: number };

export async function getLandingStats(): Promise<LandingStat[]> {
  const [verifiedElectricians, faultsResolved, certificates, reviewTotal, reviewsSatisfied] =
    await Promise.all([
      prisma.electricianProfile.count({ where: { ntaVerified: true } }),
      prisma.faultReport.count({ where: { status: "RESOLVED" } }),
      prisma.certificate.count(),
      prisma.review.count(),
      prisma.review.count({ where: { rating: { gte: SATISFIED_RATING } } }),
    ]);

  const candidates: Candidate[] = [
    { n: verifiedElectricians, value: verifiedElectricians.toLocaleString(), label: "Verified Electricians" },
    { n: faultsResolved, value: faultsResolved.toLocaleString(), label: "Faults Resolved" },
    { n: certificates, value: certificates.toLocaleString(), label: "Certificates Issued" },
  ];

  if (reviewTotal >= MIN_REVIEWS_FOR_SATISFACTION) {
    const percent = Math.round((reviewsSatisfied / reviewTotal) * 100);
    candidates.push({ n: percent, value: `${percent}%`, label: "Client Satisfaction" });
  }

  /**
   * Nothing at or below zero is shown.
   *
   * "0 Certificates Issued" on a landing page is an argument against signing
   * up. Counting honestly does not oblige us to advertise an empty shelf, and
   * each figure reappears on its own the week after it has something to say.
   *
   * The test is on `n`, not on the rendered string: filtering `value !== "0"`
   * would keep a satisfaction score of "0%" — every review below four stars —
   * which is the single figure we would least want on the page.
   */
  return candidates
    .filter((c) => c.n > 0)
    .map(({ value, label }) => ({ value, label }));
}
