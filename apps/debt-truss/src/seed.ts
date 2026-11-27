import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { DebtKind, DebtStatus, ReadingMethod, Schema } from './model';
import { addDays, toIsoDate } from './domain/rules';

interface SeedDebtSpec {
  title: string;
  area: string;
  kind: DebtKind;
  principalHours: number;
  interestHoursPerSprint: number;
  compounding: boolean;
  blocks: boolean;
  status: DebtStatus;
  openedSprintsAgo: number;
  paidHours?: number;
  paidSprintsAgo?: number;
  acceptedReason?: string;
  reviewDaysFromNow?: number;
  readingMethod?: ReadingMethod;
  readingSprintIdx?: number; // 0 = oldest, 7 = current
  ownerIdx: number;
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const admin = ctx.personas[0];
  const eng1 = ctx.personas[1] ?? admin;
  const eng2 = ctx.personas[2] ?? eng1;
  const eng3 = ctx.personas[3] ?? eng1;
  const owners = [admin, eng1, eng2, eng3];

  const todayIso = toIsoDate(ctx.now);

  // 8 sprints of history (each 14 days), current sprint = Sprint 8
  // Capacity 400h, debtSharePct 20% => budget 80h.
  const sprints = [];
  for (let i = 0; i < 8; i++) {
    const startOffset = -(8 - i) * 14 + 7;
    const startsOn = addDays(todayIso, startOffset);
    const endsOn = addDays(startsOn, 13);
    const sp = await store.repo('Sprint').create({
      label: `Sprint ${i + 1}`,
      startsOn,
      endsOn,
      capacityHours: 400,
      debtSharePct: 20,
      leadSub: admin.sub,
    });
    sprints.push(sp);
  }
  const currentSprint = sprints[7];

  // 34 items over 5 areas (Checkout, Auth, Billing, Pipeline, Edge):
  // 11 paid, 3 accepted (1 due for review), 4 compounding,
  // 1 claimed 14 h/sprint with NO reading (blocked from planning),
  // 1 principal 40 / interest 5 (8 sprints break-even, beyond horizon - AC1),
  // current sprint plan using ~96% of 80h budget (77h / 80h = 96.25%),
  // debt service ratio just above 0.15 saturated line (sum active interest ~66h / 400h = 16.5%).
  const specs: SeedDebtSpec[] = [
    // --- PLANNED / HIGH-RATE ITEMS (sum = 77h of 80h = 96%) ---
    { title: 'Deduplicate checkout tax retry queue', area: 'Checkout', kind: 'code', principalHours: 16, interestHoursPerSprint: 7.5, compounding: true, blocks: false, status: 'planned', openedSprintsAgo: 5, readingMethod: 'incident_log', readingSprintIdx: 7, ownerIdx: 1 },
    { title: 'Cache JWT keyset in auth gateway', area: 'Auth', kind: 'infra', principalHours: 14, interestHoursPerSprint: 6.0, compounding: false, blocks: false, status: 'planned', openedSprintsAgo: 4, readingMethod: 'ci_timing', readingSprintIdx: 6, ownerIdx: 2 },
    { title: 'Parallelize billing invoice PDF worker', area: 'Billing', kind: 'build', principalHours: 20, interestHoursPerSprint: 6.5, compounding: true, blocks: false, status: 'planned', openedSprintsAgo: 6, readingMethod: 'ci_timing', readingSprintIdx: 7, ownerIdx: 3 },
    { title: 'Split flaky e2e fixtures in checkout suite', area: 'Checkout', kind: 'test', principalHours: 15, interestHoursPerSprint: 4.5, compounding: false, blocks: false, status: 'planned', openedSprintsAgo: 3, ownerIdx: 1 },
    { title: 'Trim cold-start bundle in edge router', area: 'Edge', kind: 'build', principalHours: 12, interestHoursPerSprint: 3.5, compounding: false, blocks: false, status: 'in_progress', openedSprintsAgo: 4, paidHours: 4, ownerIdx: 2 },

    // --- UNMEASURED 14 h/sprint CLAIM (AC3: blocked from planning, no reading) ---
    { title: 'Rewrite legacy webhook dispatcher', area: 'Pipeline', kind: 'code', principalHours: 28, interestHoursPerSprint: 14.0, compounding: true, blocks: false, status: 'open', openedSprintsAgo: 5, ownerIdx: 3 },

    // --- BEYOND HORIZON ITEM (AC1: principal 40, interest 5 -> 8 sprints > 6) ---
    { title: 'Consolidate dual currency ledger tables', area: 'Billing', kind: 'data', principalHours: 40, interestHoursPerSprint: 5.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 6, ownerIdx: 1 },

    // --- MORE OPEN / IN-PROGRESS ITEMS ---
    { title: 'Migrate session store off deprecated driver', area: 'Auth', kind: 'infra', principalHours: 36, interestHoursPerSprint: 4.0, compounding: true, blocks: false, status: 'open', openedSprintsAgo: 7, ownerIdx: 2 },
    { title: 'Replace hand-rolled CSV parser in ingest', area: 'Pipeline', kind: 'code', principalHours: 24, interestHoursPerSprint: 3.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 4, ownerIdx: 3 },
    { title: 'Standardize error envelopes across edge APIs', area: 'Edge', kind: 'docs', principalHours: 18, interestHoursPerSprint: 2.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 3, ownerIdx: 1 },
    { title: 'Add contract tests for refund webhooks', area: 'Billing', kind: 'test', principalHours: 22, interestHoursPerSprint: 2.5, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 5, ownerIdx: 2 },
    { title: 'Remove circular imports in cart reducer', area: 'Checkout', kind: 'code', principalHours: 16, interestHoursPerSprint: 2.0, compounding: false, blocks: false, status: 'in_progress', openedSprintsAgo: 3, paidHours: 6, ownerIdx: 1 },
    { title: 'Document partition key strategy for events', area: 'Pipeline', kind: 'docs', principalHours: 10, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 2, ownerIdx: 3 },
    { title: 'Upgrade TLS cipher suite on edge proxy', area: 'Edge', kind: 'infra', principalHours: 20, interestHoursPerSprint: 1.5, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 4, ownerIdx: 2 },
    { title: 'Prune orphaned feature flags in checkout', area: 'Checkout', kind: 'code', principalHours: 12, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 2, ownerIdx: 1 },
    { title: 'Stabilize nightly warehouse backfill script', area: 'Pipeline', kind: 'data', principalHours: 30, interestHoursPerSprint: 2.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 5, ownerIdx: 3 },
    { title: 'Clean up redundant OAuth scope checks', area: 'Auth', kind: 'code', principalHours: 14, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 3, ownerIdx: 2 },
    { title: 'Index archive invoice lookup by tenant', area: 'Billing', kind: 'data', principalHours: 18, interestHoursPerSprint: 1.5, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 4, ownerIdx: 3 },
    { title: 'Unify rate-limit headers across edge nodes', area: 'Edge', kind: 'infra', principalHours: 16, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 2, ownerIdx: 1 },
    { title: 'Add smoke checks for SSO metadata rotation', area: 'Auth', kind: 'test', principalHours: 14, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'open', openedSprintsAgo: 3, ownerIdx: 2 },

    // --- 3 ACCEPTED ITEMS (1 due for review, still count in service ratio) ---
    { title: 'Retain legacy XML export for 2 enterprise accounts', area: 'Billing', kind: 'code', principalHours: 50, interestHoursPerSprint: 2.0, compounding: false, blocks: false, status: 'accepted', openedSprintsAgo: 8, acceptedReason: 'Contractual obligation until Q2 renewal; review before next renewal cycle.', reviewDaysFromNow: -5, ownerIdx: 1 },
    { title: 'Keep dual-write shim during auth v2 rollout', area: 'Auth', kind: 'infra', principalHours: 32, interestHoursPerSprint: 1.5, compounding: false, blocks: false, status: 'accepted', openedSprintsAgo: 6, acceptedReason: 'Required for zero-downtime migration of mobile clients still on v1.', reviewDaysFromNow: 45, ownerIdx: 2 },
    { title: 'Defer strict schema check on partner CSV drop', area: 'Pipeline', kind: 'data', principalHours: 24, interestHoursPerSprint: 1.0, compounding: false, blocks: false, status: 'accepted', openedSprintsAgo: 5, acceptedReason: 'Partner migrating to JSON API next quarter; temporary exception signed off.', reviewDaysFromNow: 60, ownerIdx: 3 },

    // --- 11 PAID ITEMS ---
    { title: 'Replace polling lock in checkout inventory', area: 'Checkout', kind: 'code', principalHours: 18, interestHoursPerSprint: 5.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 8, paidHours: 18, paidSprintsAgo: 5, ownerIdx: 1 },
    { title: 'Eliminate N+1 queries on order summary', area: 'Checkout', kind: 'data', principalHours: 14, interestHoursPerSprint: 4.5, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 7, paidHours: 14, paidSprintsAgo: 4, ownerIdx: 1 },
    { title: 'Fix token refresh race in browser SDK', area: 'Auth', kind: 'code', principalHours: 12, interestHoursPerSprint: 4.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 7, paidHours: 12, paidSprintsAgo: 4, ownerIdx: 2 },
    { title: 'Cache RBAC policy graph per request', area: 'Auth', kind: 'infra', principalHours: 16, interestHoursPerSprint: 5.5, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 6, paidHours: 16, paidSprintsAgo: 3, ownerIdx: 2 },
    { title: 'Automate monthly tax table sync', area: 'Billing', kind: 'build', principalHours: 10, interestHoursPerSprint: 3.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 8, paidHours: 10, paidSprintsAgo: 6, ownerIdx: 3 },
    { title: 'Consolidate duplicate Stripe webhook handlers', area: 'Billing', kind: 'code', principalHours: 15, interestHoursPerSprint: 4.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 6, paidHours: 15, paidSprintsAgo: 2, ownerIdx: 3 },
    { title: 'Partition raw clickstream table by day', area: 'Pipeline', kind: 'data', principalHours: 22, interestHoursPerSprint: 6.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 8, paidHours: 22, paidSprintsAgo: 5, ownerIdx: 3 },
    { title: 'Add dead-letter replay CLI for ingest', area: 'Pipeline', kind: 'infra', principalHours: 14, interestHoursPerSprint: 3.5, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 5, paidHours: 14, paidSprintsAgo: 2, ownerIdx: 1 },
    { title: 'Enable HTTP/3 keepalive on edge ingress', area: 'Edge', kind: 'infra', principalHours: 12, interestHoursPerSprint: 3.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 7, paidHours: 12, paidSprintsAgo: 3, ownerIdx: 2 },
    { title: 'Remove legacy polyfills from edge worker', area: 'Edge', kind: 'build', principalHours: 8, interestHoursPerSprint: 2.5, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 6, paidHours: 8, paidSprintsAgo: 2, ownerIdx: 1 },
    { title: 'Document incident runbook for DNS failover', area: 'Edge', kind: 'docs', principalHours: 6, interestHoursPerSprint: 2.0, compounding: false, blocks: false, status: 'paid', openedSprintsAgo: 5, paidHours: 6, paidSprintsAgo: 1, ownerIdx: 0 },
  ];

  for (const s of specs) {
    const owner = owners[s.ownerIdx] ?? eng1;
    const openedOn = addDays(todayIso, -s.openedSprintsAgo * 14);
    const paidOn = s.paidSprintsAgo !== undefined ? addDays(todayIso, -s.paidSprintsAgo * 14) : null;
    const reviewOn = s.reviewDaysFromNow !== undefined ? addDays(todayIso, s.reviewDaysFromNow) : null;

    const item = await store.repo('DebtItem').create({
      title: s.title,
      area: s.area,
      kind: s.kind,
      principalHours: s.principalHours,
      interestHoursPerSprint: s.interestHoursPerSprint,
      compounding: s.compounding,
      blocks: s.blocks,
      status: s.status,
      openedOn,
      paidOn,
      acceptedReason: s.acceptedReason ?? null,
      reviewOn,
      ownerSub: owner.sub,
      ownerName: owner.name,
    });

    if (s.paidHours && s.paidHours > 0) {
      const sp = s.paidSprintsAgo !== undefined ? sprints[Math.max(0, 7 - s.paidSprintsAgo)] : currentSprint;
      await store.repo('PaydownEntry').create({
        debtItemId: item.id,
        sprintId: sp.id,
        ownerSub: owner.sub,
        hours: s.paidHours,
        on: paidOn ?? todayIso,
        note: s.status === 'paid' ? 'Completed and signed off.' : 'Partial paydown coat applied.',
      });
    }

    if (s.readingMethod && s.readingSprintIdx !== undefined) {
      await store.repo('InterestReading').create({
        debtItemId: item.id,
        sprintId: sprints[s.readingSprintIdx].id,
        ownerSub: owner.sub,
        hoursLost: s.interestHoursPerSprint,
        method: s.readingMethod,
        note: 'Measured from sprint telemetry.',
      });
    }
  }
}
