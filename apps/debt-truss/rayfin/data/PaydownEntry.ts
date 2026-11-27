import { date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class PaydownEntry {
  @uuid() id!: string;
  @uuid() debtItemId!: string;
  @uuid() sprintId!: string;
  @text({ min: 1, max: 60 }) ownerSub!: string;
  @decimal() hours!: number;
  @date() on!: Date;
  @text({ max: 200, optional: true }) note?: string;
}
