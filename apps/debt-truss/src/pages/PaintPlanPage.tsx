import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  Input,
  PageHeader,
  Progress,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { SATURATED } from '../domain/config';
import { loadDebtSnapshot, updateSprintDebtShare } from '../domain/debt';
import {
  computeDebtServiceRatio,
  evaluateDebtItems,
  planSprint,
  suggestedDebtSharePct,
} from '../domain/rules';
import type { Schema } from '../model';

export function PaintPlanPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  const [shareDraft, setShareDraft] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Paint plan" meta="Avalanche sprint planner & debt budget" />
        {error && <InlineError error={error} />}
        <DataState state={state}>
          {(data) => {
            const sprint = data.sprints[0];
            if (!sprint) return null;
            const evaluated = evaluateDebtItems(data.items, data.sprints, data.paydowns, data.readings, now);
            const budget = (sprint.capacityHours * sprint.debtSharePct) / 100;
            const plan = planSprint(evaluated, budget);
            const serviceRatio = computeDebtServiceRatio(data.items, sprint.capacityHours);
            const suggested = suggestedDebtSharePct(sprint.debtSharePct, serviceRatio);
            const unmeasured = evaluated.filter((e) => plan.skippedNoEvidence.includes(e.item.id));

            async function handleSaveShare() {
              setError(null);
              try {
                await updateSprintDebtShare(store, me, sprint, Number(shareDraft || sprint.debtSharePct));
                await state.reload();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not update share.');
              }
            }

            return (
              <div className="space-y-6">
                <StatStrip>
                  <Stat label="Sprint budget" value={`${budget.toFixed(0)} h (${sprint.debtSharePct}%)`} />
                  <Stat label="Allocated" value={`${plan.allocatedHours.toFixed(1)} h (${plan.utilizationPct}%)`} />
                  <Stat label="Debt service ratio" value={`${(serviceRatio * 100).toFixed(1)}%`} />
                  <Stat
                    label="Suggested share"
                    value={serviceRatio > SATURATED ? `${suggested}% (+5% saturated)` : `${suggested}%`}
                  />
                </StatStrip>

                <Section title="Budget utilization">
                  <Progress value={plan.utilizationPct} label={`${plan.allocatedHours}h / ${budget}h`} />
                  {me.isAdmin && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        aria-label="Debt share percent"
                        className="w-24"
                        value={shareDraft || String(sprint.debtSharePct)}
                        onChange={(e) => setShareDraft(e.target.value)}
                      />
                      <Button size="sm" onClick={handleSaveShare}>
                        Update share %
                      </Button>
                    </div>
                  )}
                </Section>

                <Section title="Planned avalanche allocations">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Debt item</Th>
                          <Th numeric>Allocated</Th>
                          <Th numeric>Rate</Th>
                          <Th numeric>Break-even</Th>
                          <Th>Chunk</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {plan.allocations.map((a) => (
                          <Tr key={a.debtItemId}>
                            <Td className="font-medium text-fg">{a.title}</Td>
                            <Td numeric>{a.allocatedHours.toFixed(1)}h</Td>
                            <Td numeric>{(a.interestRate * 100).toFixed(0)}%</Td>
                            <Td numeric>{a.breakEvenSprints.toFixed(1)} sp</Td>
                            <Td>
                              <Badge tone={a.partial ? 'warn' : 'ok'}>
                                {a.partial ? 'Partial (≥4h)' : 'Full'}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>

                {unmeasured.length > 0 && (
                  <Section title="Blocked from planning (missing interest reading >8 h/sp)">
                    <TableWrap>
                      <Table>
                        <thead>
                          <Tr>
                            <Th>Debt item</Th>
                            <Th numeric>Claimed interest</Th>
                            <Th>Reason</Th>
                          </Tr>
                        </thead>
                        <tbody>
                          {unmeasured.map((ev) => (
                            <Tr key={ev.item.id}>
                              <Td className="font-medium text-fg">{ev.item.title}</Td>
                              <Td numeric>{ev.item.interestHoursPerSprint.toFixed(1)} h/sp</Td>
                              <Td>
                                <Badge tone="bad">Needs reading in last 3 sprints</Badge>
                              </Td>
                            </Tr>
                          ))}
                        </tbody>
                      </Table>
                    </TableWrap>
                  </Section>
                )}
              </div>
            );
          }}
        </DataState>
      </div>
    </AppShell>
  );
}
