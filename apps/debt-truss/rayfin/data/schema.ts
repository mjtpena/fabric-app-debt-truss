import { AppMarker } from './AppMarker.js';
import { DebtItem } from './DebtItem.js';
import { InterestReading } from './InterestReading.js';
import { PaydownEntry } from './PaydownEntry.js';
import { Person } from './Person.js';
import { Sprint } from './Sprint.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  DebtItem: DebtItem;
  Sprint: Sprint;
  PaydownEntry: PaydownEntry;
  InterestReading: InterestReading;
};

export const schema = [Person, AppMarker, DebtItem, Sprint, PaydownEntry, InterestReading];
