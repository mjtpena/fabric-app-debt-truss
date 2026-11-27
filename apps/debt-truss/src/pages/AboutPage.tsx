import { AppShell } from '@x10/shared/runtime';
import { PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import {
  ACCEPT_REASON_MIN,
  COMPOUNDING_RATE,
  EVIDENCE_LOOKBACK_SPRINTS,
  EVIDENCE_THRESHOLD_HOURS,
  HORIZON_SPRINTS,
  MIN_CHUNK_HOURS,
  REVIEW_SPRINTS,
  SATURATED,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <PageHeader title="About Truss" meta="Tech-debt paydown & payback" />

        <Section title="Why Truss">
          <p className="text-sm leading-relaxed text-muted">
            Promises to spend 20% of engineering capacity on tech debt are rarely auditable. Truss prices every debt
            item with principal (hours to fix) and interest (hours lost per sprint), ranks work by avalanche payback
            rate, allocates sprint budgets without exceeding capacity, and requires measured evidence for large
            interest claims.
          </p>
        </Section>

        <Section title="Paydown rules & thresholds">
          <StatStrip>
            <Stat label="Payback horizon" value={`${HORIZON_SPRINTS} sprints`} />
            <Stat label="Min partial chunk" value={`${MIN_CHUNK_HOURS} hours`} />
            <Stat label="Compounding rate" value={`${(COMPOUNDING_RATE * 100).toFixed(0)}% / sprint`} />
            <Stat label="Saturation line" value={`${(SATURATED * 100).toFixed(0)}% DSR`} />
          </StatStrip>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>
              <strong>Break-even &amp; avalanche rank:</strong> <code>remainingPrincipal / interestHoursPerSprint</code>{' '}
              must be ≤ {HORIZON_SPRINTS} sprints (unless blocking an in-horizon item). Ranked highest{' '}
              <code>interest / remainingPrincipal</code> first.
            </li>
            <li>
              <strong>Evidence gate:</strong> Claims above {EVIDENCE_THRESHOLD_HOURS} h/sprint require an{' '}
              <code>InterestReading</code> from the last {EVIDENCE_LOOKBACK_SPRINTS} sprints before they can be planned.
            </li>
            <li>
              <strong>Debt acceptance:</strong> Lead-only (an owner cannot accept their own debt), requires a reason of
              at least {ACCEPT_REASON_MIN} characters, sets a review date {REVIEW_SPRINTS} sprints ahead, and continues
              counting in the debt service ratio.
            </li>
          </ul>
        </Section>

        <Section title="Governance note">
          <p className="text-sm text-muted">
            Truss supports engineering capacity planning and technical-debt prioritization; it is a planning aid, not
            formal financial or audit advice.
          </p>
        </Section>
      </div>
    </AppShell>
  );
}
