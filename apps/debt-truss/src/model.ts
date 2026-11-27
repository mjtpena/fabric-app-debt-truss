import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type DebtKind = 'code' | 'test' | 'build' | 'infra' | 'docs' | 'data';
export type DebtStatus = 'open' | 'planned' | 'in_progress' | 'paid' | 'accepted';
export type ReadingMethod = 'incident_log' | 'ci_timing' | 'survey' | 'estimate';

export const limits = {
  title: { min: 3, max: 100 },
  area: { min: 1, max: 40 },
  acceptedReason: { min: 20, max: 300 },
  sprintLabel: { min: 2, max: 20 },
  debtSharePct: { min: 0, max: 50 },
  paydownNote: { max: 200 },
  readingNote: { max: 300 },
} as const;

export interface DebtItem {
  id: string;
  title: string;
  area: string;
  kind: DebtKind;
  principalHours: number;
  interestHoursPerSprint: number;
  compounding: boolean;
  blocks: boolean;
  status: DebtStatus;
  openedOn: string;
  paidOn: string | null;
  acceptedReason: string | null;
  reviewOn: string | null;
  ownerSub: string;
  ownerName: string;
}

export interface Sprint {
  id: string;
  label: string;
  startsOn: string;
  endsOn: string;
  capacityHours: number;
  debtSharePct: number;
  leadSub: string;
}

export interface PaydownEntry {
  id: string;
  debtItemId: string;
  sprintId: string;
  ownerSub: string;
  hours: number;
  on: string;
  note: string | null;
}

export interface InterestReading {
  id: string;
  debtItemId: string;
  sprintId: string;
  ownerSub: string;
  hoursLost: number;
  method: ReadingMethod;
  note: string | null;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  DebtItem: DebtItem;
  Sprint: Sprint;
  PaydownEntry: PaydownEntry;
  InterestReading: InterestReading;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  DebtItem: {
    name: 'DebtItem',
    fields: {
      id: 'uuid',
      title: 'text',
      area: 'text',
      kind: 'set',
      principalHours: 'decimal',
      interestHoursPerSprint: 'decimal',
      compounding: 'bool',
      blocks: 'bool',
      status: 'set',
      openedOn: 'date',
      paidOn: 'date',
      acceptedReason: 'text',
      reviewOn: 'date',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  Sprint: {
    name: 'Sprint',
    fields: {
      id: 'uuid',
      label: 'text',
      startsOn: 'date',
      endsOn: 'date',
      capacityHours: 'decimal',
      debtSharePct: 'int',
      leadSub: 'text',
    },
  },
  PaydownEntry: {
    name: 'PaydownEntry',
    fields: {
      id: 'uuid',
      debtItemId: 'uuid',
      sprintId: 'uuid',
      ownerSub: 'text',
      hours: 'decimal',
      on: 'date',
      note: 'text',
    },
  },
  InterestReading: {
    name: 'InterestReading',
    fields: {
      id: 'uuid',
      debtItemId: 'uuid',
      sprintId: 'uuid',
      ownerSub: 'text',
      hoursLost: 'decimal',
      method: 'set',
      note: 'text',
    },
  },
};
