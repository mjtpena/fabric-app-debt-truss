import type { DebtItem, InterestReading, PaydownEntry, Sprint } from '../model';
import {
  ACCEPT_REASON_MIN,
  COMPOUNDING_RATE,
  EVIDENCE_LOOKBACK_SPRINTS,
  EVIDENCE_THRESHOLD_HOURS,
  HORIZON_SPRINTS,
  MIN_CHUNK_HOURS,
  REVIEW_SPRINTS,
  SATURATED,
  SATURATED_BUMP_PCT,
  SPRINT_DAYS,
} from './config';

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso.slice(0, 10)}T00:00:00.000Z`);
  const b = Date.parse(`${toIso.slice(0, 10)}T00:00:00.000Z`);
  return Math.floor((b - a) / 86_400_000);
}

export function computePaidHours(itemId: string, entries: PaydownEntry[]): number {
  return entries.filter((e) => e.debtItemId === itemId).reduce((s, e) => s + e.hours, 0);
}

export function computeRemainingPrincipal(item: Pick<DebtItem, 'id' | 'principalHours' | 'status'>, entries: PaydownEntry[]): number {
  if (item.status === 'paid') return 0;
  const paid = computePaidHours(item.id, entries);
  return Math.max(0, item.principalHours - paid);
}

/**
 * Rule 1: Break-even = remainingPrincipal / interestHoursPerSprint (in sprints).
 * Pays back inside HORIZON_SPRINTS (6) when break-even <= 6.
 */
export function computeBreakEvenSprints(remainingPrincipal: number, interestHoursPerSprint: number): number {
  if (remainingPrincipal <= 0) return 0;
  if (interestHoursPerSprint <= 0) return Number.POSITIVE_INFINITY;
  return remainingPrincipal / interestHoursPerSprint;
}

/**
 * Rule 1: Interest rate = interest / remainingPrincipal (avalanche order, highest first).
 */
export function computeInterestRate(remainingPrincipal: number, interestHoursPerSprint: number): number {
  if (remainingPrincipal <= 0) return 0;
  return interestHoursPerSprint / remainingPrincipal;
}

/**
 * Rule 3: Carrying cost of an open item = sum_{k=0}^{sprintsOpen-1} interest * (1 + g)^k
 * where g = COMPOUNDING_RATE (0.03) only when compounding is true.
 */
export function computeCarryingCost(
  interestHoursPerSprint: number,
  sprintsOpen: number,
  compounding: boolean,
): number {
  const n = Math.max(0, Math.floor(sprintsOpen));
  if (n === 0 || interestHoursPerSprint <= 0) return 0;
  if (!compounding) return interestHoursPerSprint * n;
  let total = 0;
  for (let k = 0; k < n; k++) {
    total += interestHoursPerSprint * Math.pow(1 + COMPOUNDING_RATE, k);
  }
  return total;
}

/**
 * Rule 4: Debt service ratio = sum(interest of open + planned + in_progress + accepted) / sprint capacity.
 */
export function computeDebtServiceRatio(items: DebtItem[], sprintCapacityHours: number): number {
  if (sprintCapacityHours <= 0) return 0;
  const activeInterest = items
    .filter((i) => i.status !== 'paid')
    .reduce((s, i) => s + i.interestHoursPerSprint, 0);
  return activeInterest / sprintCapacityHours;
}

export function suggestedDebtSharePct(currentSharePct: number, serviceRatio: number): number {
  if (serviceRatio > SATURATED) {
    return Math.min(50, currentSharePct + SATURATED_BUMP_PCT);
  }
  return currentSharePct;
}

/**
 * Rule 5: A claimed interest above 8 h/sprint needs an InterestReading from the last 3 sprints.
 */
export function hasValidEvidence(
  item: Pick<DebtItem, 'id' | 'interestHoursPerSprint'>,
  readings: InterestReading[],
  recentSprintIds: Set<string>,
): boolean {
  if (item.interestHoursPerSprint <= EVIDENCE_THRESHOLD_HOURS) return true;
  return readings.some((r) => r.debtItemId === item.id && recentSprintIds.has(r.sprintId));
}

export function validateAcceptReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (trimmed.length < ACCEPT_REASON_MIN) {
    return `Acceptance reason must be at least ${ACCEPT_REASON_MIN} characters (currently ${trimmed.length}).`;
  }
  return null;
}

export function computeReviewDate(fromIso: string): string {
  return addDays(fromIso, REVIEW_SPRINTS * SPRINT_DAYS);
}

export interface EvaluatedDebtItem {
  item: DebtItem;
  paidHours: number;
  remainingPrincipal: number;
  paidRatio: number;
  breakEvenSprints: number;
  paysBackInHorizon: boolean;
  interestRate: number;
  sprintsOpen: number;
  carryingCost: number;
  needsEvidence: boolean;
  evidenceValid: boolean;
  reviewDue: boolean;
}

export function evaluateDebtItems(
  items: DebtItem[],
  sprints: Sprint[],
  paydowns: PaydownEntry[],
  readings: InterestReading[],
  now: Date,
): EvaluatedDebtItem[] {
  const todayIso = toIsoDate(now);
  const sortedSprints = [...sprints].sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  const recentSprintIds = new Set(sortedSprints.slice(0, EVIDENCE_LOOKBACK_SPRINTS).map((s) => s.id));

  return items.map((item) => {
    const paidHours = computePaidHours(item.id, paydowns);
    const remainingPrincipal = computeRemainingPrincipal(item, paydowns);
    const paidRatio = item.principalHours > 0 ? Math.min(1, paidHours / item.principalHours) : 1;
    const breakEvenSprints = computeBreakEvenSprints(remainingPrincipal, item.interestHoursPerSprint);
    const paysBackInHorizon = breakEvenSprints <= HORIZON_SPRINTS;
    const interestRate = computeInterestRate(remainingPrincipal, item.interestHoursPerSprint);
    const endIso = item.paidOn ? item.paidOn.slice(0, 10) : todayIso;
    const sprintsOpen = Math.max(0, Math.floor(daysBetween(item.openedOn.slice(0, 10), endIso) / SPRINT_DAYS));
    const carryingCost = computeCarryingCost(item.interestHoursPerSprint, sprintsOpen, item.compounding);
    const needsEvidence = item.interestHoursPerSprint > EVIDENCE_THRESHOLD_HOURS;
    const evidenceValid = hasValidEvidence(item, readings, recentSprintIds);
    const reviewDue =
      item.status === 'accepted' && !!item.reviewOn && item.reviewOn.slice(0, 10) <= todayIso;

    return {
      item,
      paidHours,
      remainingPrincipal,
      paidRatio,
      breakEvenSprints,
      paysBackInHorizon,
      interestRate,
      sprintsOpen,
      carryingCost,
      needsEvidence,
      evidenceValid,
      reviewDue,
    };
  });
}

export type TrussLens = 'rate' | 'principal' | 'age' | 'kind' | 'status';

/**
 * Shared rank comparator so the bridge's rust order and the list view's rank order are identical for any lens (AC5).
 */
export function rankEvaluatedItems(items: EvaluatedDebtItem[], lens: TrussLens): EvaluatedDebtItem[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (lens === 'rate') {
      return b.interestRate - a.interestRate || a.item.title.localeCompare(b.item.title);
    }
    if (lens === 'principal') {
      return b.remainingPrincipal - a.remainingPrincipal || b.item.principalHours - a.item.principalHours;
    }
    if (lens === 'age') {
      return b.sprintsOpen - a.sprintsOpen || a.item.openedOn.localeCompare(b.item.openedOn);
    }
    if (lens === 'kind') {
      return a.item.kind.localeCompare(b.item.kind) || b.interestRate - a.interestRate;
    }
    return a.item.status.localeCompare(b.item.status) || b.interestRate - a.interestRate;
  });
  return copy;
}

export interface PlannedAllocation {
  debtItemId: string;
  title: string;
  allocatedHours: number;
  partial: boolean;
  interestRate: number;
  breakEvenSprints: number;
}

export interface SprintPlanResult {
  budgetHours: number;
  allocatedHours: number;
  utilizationPct: number;
  allocations: PlannedAllocation[];
  skippedNoEvidence: string[];
  skippedBeyondHorizon: string[];
}

/**
 * Rule 2: planSprint(items, budget) walks the avalanche ranking (highest interestRate first),
 * allocates whole items, and fills the end with a partial chunk of at least MIN_CHUNK_HOURS (4);
 * never exceeds budget, never plans items beyond HORIZON_SPRINTS unless `blocks` is true,
 * and never plans items > 8 h/sprint without recent evidence.
 */
export function planSprint(evaluated: EvaluatedDebtItem[], budgetHours: number): SprintPlanResult {
  const budget = Math.max(0, budgetHours);
  const candidates = rankEvaluatedItems(
    evaluated.filter((e) => e.item.status !== 'paid' && e.item.status !== 'accepted' && e.remainingPrincipal > 0),
    'rate',
  );

  const allocations: PlannedAllocation[] = [];
  const skippedNoEvidence: string[] = [];
  const skippedBeyondHorizon: string[] = [];
  let remainingBudget = budget;

  for (const cand of candidates) {
    if (!cand.evidenceValid) {
      skippedNoEvidence.push(cand.item.id);
      continue;
    }
    if (!cand.paysBackInHorizon && !cand.item.blocks) {
      skippedBeyondHorizon.push(cand.item.id);
      continue;
    }
    if (remainingBudget <= 0) break;

    if (cand.remainingPrincipal <= remainingBudget + 1e-9) {
      const alloc = Math.round(cand.remainingPrincipal * 10) / 10;
      allocations.push({
        debtItemId: cand.item.id,
        title: cand.item.title,
        allocatedHours: alloc,
        partial: false,
        interestRate: cand.interestRate,
        breakEvenSprints: cand.breakEvenSprints,
      });
      remainingBudget = Math.max(0, remainingBudget - alloc);
    } else if (remainingBudget >= MIN_CHUNK_HOURS) {
      const alloc = Math.floor(remainingBudget * 10) / 10;
      allocations.push({
        debtItemId: cand.item.id,
        title: cand.item.title,
        allocatedHours: alloc,
        partial: true,
        interestRate: cand.interestRate,
        breakEvenSprints: cand.breakEvenSprints,
      });
      remainingBudget = 0;
      break;
    }
  }

  const allocatedHours = Math.round(allocations.reduce((s, a) => s + a.allocatedHours, 0) * 10) / 10;
  const utilizationPct = budget > 0 ? Math.round((allocatedHours / budget) * 100) : 0;

  return {
    budgetHours: budget,
    allocatedHours,
    utilizationPct,
    allocations,
    skippedNoEvidence,
    skippedBeyondHorizon,
  };
}
