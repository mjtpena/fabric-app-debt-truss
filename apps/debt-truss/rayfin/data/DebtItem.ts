import { boolean, date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type DebtKind = 'code' | 'test' | 'build' | 'infra' | 'docs' | 'data';
export type DebtStatus = 'open' | 'planned' | 'in_progress' | 'paid' | 'accepted';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class DebtItem {
  @uuid() id!: string;
  @text({ min: 3, max: 100 }) title!: string;
  @text({ min: 1, max: 40 }) area!: string;
  @set('code', 'test', 'build', 'infra', 'docs', 'data') kind!: DebtKind;
  @decimal() principalHours!: number;
  @decimal() interestHoursPerSprint!: number;
  @boolean() compounding!: boolean;
  @boolean() blocks!: boolean;
  @set('open', 'planned', 'in_progress', 'paid', 'accepted') status!: DebtStatus;
  @date() openedOn!: Date;
  @date({ optional: true }) paidOn?: Date;
  @text({ max: 300, optional: true }) acceptedReason?: string;
  @date({ optional: true }) reviewOn?: Date;
  @text({ min: 1, max: 60 }) ownerSub!: string;
  @text({ min: 1, max: 100 }) ownerName!: string;
}
