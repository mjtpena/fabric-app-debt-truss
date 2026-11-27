import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type { DebtItem, DebtKind, InterestReading, PaydownEntry, ReadingMethod, Schema, Sprint } from '../model';
import { limits } from '../model';
import { computeReviewDate, toIsoDate, validateAcceptReason } from './rules';

export interface DebtSnapshot {
  items: DebtItem[];
  sprints: Sprint[];
  paydowns: PaydownEntry[];
  readings: InterestReading[];
}

export async function loadDebtSnapshot(store: DataStore<Schema>): Promise<DebtSnapshot> {
  const [items, sprints, paydowns, readings] = await Promise.all([
    store.repo('DebtItem').list({ orderBy: { field: 'openedOn', dir: 'desc' } }),
    store.repo('Sprint').list({ orderBy: { field: 'startsOn', dir: 'desc' } }),
    store.repo('PaydownEntry').list({ orderBy: { field: 'on', dir: 'desc' } }),
    store.repo('InterestReading').list(),
  ]);
  return { items, sprints, paydowns, readings };
}

export async function createDebtItem(
  store: DataStore<Schema>,
  actor: Person,
  input: {
    title: string;
    area: string;
    kind: DebtKind;
    principalHours: number;
    interestHoursPerSprint: number;
    compounding: boolean;
    blocks: boolean;
  },
  now = new Date(),
): Promise<DebtItem> {
  const title = input.title.trim();
  const area = input.area.trim();
  if (title.length < limits.title.min || title.length > limits.title.max) {
    throw new RuleError(`Title must be ${limits.title.min}–${limits.title.max} characters.`);
  }
  if (area.length < limits.area.min || area.length > limits.area.max) {
    throw new RuleError(`Area must be ${limits.area.min}–${limits.area.max} characters.`);
  }
  if (input.principalHours <= 0) {
    throw new RuleError('Principal hours must be greater than zero.');
  }
  if (input.interestHoursPerSprint < 0) {
    throw new RuleError('Interest hours per sprint cannot be negative.');
  }

  return store.repo('DebtItem').create({
    title,
    area,
    kind: input.kind,
    principalHours: input.principalHours,
    interestHoursPerSprint: input.interestHoursPerSprint,
    compounding: input.compounding,
    blocks: input.blocks,
    status: 'open',
    openedOn: toIsoDate(now),
    paidOn: null,
    acceptedReason: null,
    reviewOn: null,
    ownerSub: actor.sub,
    ownerName: actor.displayName,
  });
}

export async function logPaydownHours(
  store: DataStore<Schema>,
  actor: Person,
  item: DebtItem,
  sprintId: string,
  input: { hours: number; note?: string },
  now = new Date(),
): Promise<PaydownEntry> {
  if (input.hours <= 0) {
    throw new RuleError('Hours logged must be greater than zero.');
  }
  const note = input.note?.trim() || null;
  if (note && note.length > limits.paydownNote.max) {
    throw new RuleError(`Note must be at most ${limits.paydownNote.max} characters.`);
  }

  const entry = await store.repo('PaydownEntry').create({
    debtItemId: item.id,
    sprintId,
    ownerSub: actor.sub,
    hours: input.hours,
    on: toIsoDate(now),
    note,
  });

  if (item.status === 'open' || item.status === 'planned') {
    await store.repo('DebtItem').update(item.id, { status: 'in_progress' });
  }
  return entry;
}

export async function recordInterestReading(
  store: DataStore<Schema>,
  actor: Person,
  itemId: string,
  sprintId: string,
  input: { hoursLost: number; method: ReadingMethod; note?: string },
): Promise<InterestReading> {
  if (input.hoursLost < 0) {
    throw new RuleError('Measured hours lost cannot be negative.');
  }
  const note = input.note?.trim() || null;
  if (note && note.length > limits.readingNote.max) {
    throw new RuleError(`Note must be at most ${limits.readingNote.max} characters.`);
  }
  return store.repo('InterestReading').create({
    debtItemId: itemId,
    sprintId,
    ownerSub: actor.sub,
    hoursLost: input.hoursLost,
    method: input.method,
    note,
  });
}

export async function acceptDebtItem(
  store: DataStore<Schema>,
  actor: Person,
  item: DebtItem,
  reason: string,
  now = new Date(),
): Promise<DebtItem> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the tech lead can accept tech debt.');
  }
  if (item.ownerSub === actor.sub) {
    throw new PermissionError('Separation of duties: an owner cannot accept their own debt item.');
  }
  const reasonError = validateAcceptReason(reason);
  if (reasonError) {
    throw new RuleError(reasonError);
  }
  const todayIso = toIsoDate(now);
  return store.repo('DebtItem').update(item.id, {
    status: 'accepted',
    acceptedReason: reason.trim(),
    reviewOn: computeReviewDate(todayIso),
  });
}

export async function signOffPaidItem(
  store: DataStore<Schema>,
  actor: Person,
  item: DebtItem,
  now = new Date(),
): Promise<DebtItem> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the tech lead can sign off a paid debt item.');
  }
  return store.repo('DebtItem').update(item.id, {
    status: 'paid',
    paidOn: toIsoDate(now),
  });
}

export async function updateSprintDebtShare(
  store: DataStore<Schema>,
  actor: Person,
  sprint: Sprint,
  debtSharePct: number,
): Promise<Sprint> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only the tech lead can change the sprint debt share.');
  }
  if (debtSharePct < limits.debtSharePct.min || debtSharePct > limits.debtSharePct.max) {
    throw new RuleError(`Debt share must be between ${limits.debtSharePct.min}% and ${limits.debtSharePct.max}%.`);
  }
  return store.repo('Sprint').update(sprint.id, { debtSharePct: Math.round(debtSharePct) });
}
