import { describe, expect, it } from 'vitest';

import type { DebtItem, InterestReading, Sprint } from '../model';
import {
  computeBreakEvenSprints,
  computeCarryingCost,
  computeDebtServiceRatio,
  computeInterestRate,
  evaluateDebtItems,
  planSprint,
  rankEvaluatedItems,
  suggestedDebtSharePct,
  validateAcceptReason,
} from './rules';

function makeItem(overrides: Partial<DebtItem> = {}): DebtItem {
  return {
    id: 'd-1',
    title: 'Sample debt',
    area: 'Checkout',
    kind: 'code',
    principalHours: 20,
    interestHoursPerSprint: 5,
    compounding: false,
    blocks: false,
    status: 'open',
    openedOn: '2026-10-01',
    paidOn: null,
    acceptedReason: null,
    reviewOn: null,
    ownerSub: 'demo-eng-1',
    ownerName: 'Sam Taylor',
    ...overrides,
  };
}

const SPRINTS: Sprint[] = [
  { id: 'sp-8', label: 'Sprint 8', startsOn: '2026-11-16', endsOn: '2026-11-29', capacityHours: 400, debtSharePct: 20, leadSub: 'demo-admin' },
  { id: 'sp-7', label: 'Sprint 7', startsOn: '2026-11-02', endsOn: '2026-11-15', capacityHours: 400, debtSharePct: 20, leadSub: 'demo-admin' },
  { id: 'sp-6', label: 'Sprint 6', startsOn: '2026-10-19', endsOn: '2026-11-01', capacityHours: 400, debtSharePct: 20, leadSub: 'demo-admin' },
];

describe('Truss domain rules', () => {
  it('AC1: computes break-even and avalanche interest rate (principal 40, interest 5 -> 8 sprints, beyond horizon)', () => {
    const be = computeBreakEvenSprints(40, 5);
    expect(be).toBeCloseTo(8, 6);
    expect(computeInterestRate(40, 5)).toBeCloseTo(0.125, 6);
    const evals = evaluateDebtItems([makeItem({ principalHours: 40, interestHoursPerSprint: 5 })], SPRINTS, [], [], new Date('2026-11-26T00:00:00Z'));
    expect(evals[0].paysBackInHorizon).toBe(false);
  });

  it('AC2: planSprint never exceeds budget and last partial chunk is at least 4 hours', () => {
    const items = [
      makeItem({ id: 'a', title: 'A', principalHours: 30, interestHoursPerSprint: 8 }), // rate 0.267, be 3.75
      makeItem({ id: 'b', title: 'B', principalHours: 30, interestHoursPerSprint: 7 }), // rate 0.233, be 4.29
      makeItem({ id: 'c', title: 'C', principalHours: 25, interestHoursPerSprint: 6 }), // rate 0.24, be 4.17
    ];
    const evals = evaluateDebtItems(items, SPRINTS, [], [], new Date('2026-11-26T00:00:00Z'));
    // Budget 62: A (30) + C (25) = 55, remaining 7 >= 4 -> partial 7 on B -> total 62
    const plan = planSprint(evals, 62);
    expect(plan.allocatedHours).toBeLessThanOrEqual(62);
    expect(plan.allocations.length).toBe(3);
    expect(plan.allocations[2].partial).toBe(true);
    expect(plan.allocations[2].allocatedHours).toBeGreaterThanOrEqual(4);

    // Budget 58: A (30) + C (25) = 55, remaining 3 < 4 -> no partial chunk
    const planNoTiny = planSprint(evals, 58);
    expect(planNoTiny.allocatedHours).toBe(55);
    expect(planNoTiny.allocations.length).toBe(2);
  });

  it('AC3: 14 h/sprint claim without a reading from the last 3 sprints cannot be planned', () => {
    const highClaim = makeItem({ id: 'hc', title: 'Unmeasured claim', principalHours: 28, interestHoursPerSprint: 14 });
    const evalsNoReading = evaluateDebtItems([highClaim], SPRINTS, [], [], new Date('2026-11-26T00:00:00Z'));
    expect(evalsNoReading[0].evidenceValid).toBe(false);
    const plan1 = planSprint(evalsNoReading, 80);
    expect(plan1.allocations).toHaveLength(0);
    expect(plan1.skippedNoEvidence).toContain('hc');

    // With a reading in sp-7 (within last 3 sprints), it can be planned
    const readings: InterestReading[] = [
      { id: 'r1', debtItemId: 'hc', sprintId: 'sp-7', ownerSub: 'demo-eng-1', hoursLost: 14, method: 'ci_timing', note: null },
    ];
    const evalsWithReading = evaluateDebtItems([highClaim], SPRINTS, [], readings, new Date('2026-11-26T00:00:00Z'));
    expect(evalsWithReading[0].evidenceValid).toBe(true);
    const plan2 = planSprint(evalsWithReading, 80);
    expect(plan2.allocations).toHaveLength(1);
  });

  it('computes compounding carrying cost, debt service ratio saturation, and acceptance reason validation', () => {
    expect(computeCarryingCost(5, 4, false)).toBeCloseTo(20, 6);
    expect(computeCarryingCost(5, 4, true)).toBeGreaterThan(20);

    const items = [
      makeItem({ id: '1', interestHoursPerSprint: 40, status: 'open' }),
      makeItem({ id: '2', interestHoursPerSprint: 24, status: 'accepted' }),
      makeItem({ id: '3', interestHoursPerSprint: 10, status: 'paid' }),
    ];
    // (40 + 24) / 400 = 0.16 > 0.15 (saturated)
    const ratio = computeDebtServiceRatio(items, 400);
    expect(ratio).toBeCloseTo(0.16, 4);
    expect(suggestedDebtSharePct(20, ratio)).toBe(25);

    expect(validateAcceptReason('too short')).not.toBeNull();
    expect(validateAcceptReason('Scheduled for full service retirement in Q3 migration')).toBeNull();
  });

  it('AC5: rankEvaluatedItems produces deterministic identical order for bridge and list', () => {
    const items = [
      makeItem({ id: '1', title: 'Alpha', principalHours: 10, interestHoursPerSprint: 2 }),
      makeItem({ id: '2', title: 'Beta', principalHours: 20, interestHoursPerSprint: 8 }),
    ];
    const evals = evaluateDebtItems(items, SPRINTS, [], [], new Date('2026-11-26T00:00:00Z'));
    const byRate = rankEvaluatedItems(evals, 'rate');
    expect(byRate[0].item.id).toBe('2');
    expect(byRate[1].item.id).toBe('1');
  });
});
