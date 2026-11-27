import { decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ReadingMethod = 'incident_log' | 'ci_timing' | 'survey' | 'estimate';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class InterestReading {
  @uuid() id!: string;
  @uuid() debtItemId!: string;
  @uuid() sprintId!: string;
  @text({ min: 1, max: 60 }) ownerSub!: string;
  @decimal() hoursLost!: number;
  @set('incident_log', 'ci_timing', 'survey', 'estimate') method!: ReadingMethod;
  @text({ max: 300, optional: true }) note?: string;
}
