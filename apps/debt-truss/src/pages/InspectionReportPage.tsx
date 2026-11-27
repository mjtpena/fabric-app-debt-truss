import { useCallback, useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadDebtSnapshot } from '../domain/debt';
import { computeDebtServiceRatio, evaluateDebtItems } from '../domain/rules';
import type { Schema } from '../model';

export function InspectionReportPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  const now = useMemo(() => new Date(), []);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader
          title="Inspection report"
          meta="Before / after paydown summary for the quarter"
          actions={
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              Print report
            </Button>
          }
        />
        <DataState state={state}>
          {(data) => {
            const sprint = data.sprints[0];
            const evaluated = evaluateDebtItems(data.items, data.sprints, data.paydowns, data.readings, now);
            const paid = evaluated.filter((e) => e.item.status === 'paid');
            const accepted = evaluated.filter((e) => e.item.status === 'accepted');
            const retiredInterest = paid.reduce((s, e) => s + e.item.interestHoursPerSprint, 0);
            const totalPaidHours = data.paydowns.reduce((s, p) => s + p.hours, 0);
            const ratio = sprint ? computeDebtServiceRatio(data.items, sprint.capacityHours) : 0;

            return (
              <div className="space-y-6">
                <StatStrip>
                  <Stat label="Paid items" value={String(paid.length)} />
                  <Stat label="Interest retired" value={`${retiredInterest.toFixed(1)} h/sprint`} />
                  <Stat label="Total hours painted" value={`${totalPaidHours.toFixed(0)} h`} />
                  <Stat label="Current DSR" value={`${(ratio * 100).toFixed(1)}%`} />
                </StatStrip>

                <Section title="Retired debt (paid off)">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Area</Th>
                          <Th>Item</Th>
                          <Th numeric>Principal</Th>
                          <Th numeric>Interest retired</Th>
                          <Th>Paid on</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {paid.map((ev) => (
                          <Tr key={ev.item.id}>
                            <Td>{ev.item.area}</Td>
                            <Td className="font-medium text-fg">{ev.item.title}</Td>
                            <Td numeric>{ev.item.principalHours.toFixed(1)}h</Td>
                            <Td numeric>{ev.item.interestHoursPerSprint.toFixed(1)} h/sp</Td>
                            <Td className="font-mono text-xs">{ev.item.paidOn ?? '—'}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>

                <Section title="Accepted debt under review">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Item</Th>
                          <Th numeric>Interest</Th>
                          <Th>Review date</Th>
                          <Th>Reason</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {accepted.map((ev) => (
                          <Tr key={ev.item.id}>
                            <Td className="font-medium text-fg">{ev.item.title}</Td>
                            <Td numeric>{ev.item.interestHoursPerSprint.toFixed(1)} h/sp</Td>
                            <Td>
                              <Badge tone={ev.reviewDue ? 'warn' : 'neutral'}>
                                {ev.item.reviewOn ?? '—'}
                              </Badge>
                            </Td>
                            <Td className="text-muted">{ev.item.acceptedReason}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              </div>
            );
          }}
        </DataState>
      </div>
    </AppShell>
  );
}
