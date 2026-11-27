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
  Section,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadDebtSnapshot, logPaydownHours, signOffPaidItem } from '../domain/debt';
import { evaluateDebtItems } from '../domain/rules';
import type { DebtItem, Schema } from '../model';

export function SwingStagePage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const [hoursByItem, setHoursByItem] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);

  async function handleLog(item: DebtItem, sprintId: string) {
    setError(null);
    setBusyId(item.id);
    try {
      const hours = Number(hoursByItem[item.id] ?? 4);
      await logPaydownHours(store, me, item, sprintId, { hours, note: 'Swing stage coat' }, now);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log hours.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSignOff(item: DebtItem) {
    setError(null);
    setBusyId(item.id);
    try {
      await signOffPaidItem(store, me, item, now);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-off refused.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Swing stage" meta="Log paydown hours & sign off painted members" />
        {error && <InlineError error={error} />}
        <DataState state={state}>
          {(data) => {
            const sprint = data.sprints[0];
            const evaluated = evaluateDebtItems(data.items, data.sprints, data.paydowns, data.readings, now);
            const active = evaluated.filter((e) => e.item.status !== 'paid' && e.item.status !== 'accepted');
            return (
              <Section title="Active bridge members">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Member</Th>
                        <Th numeric>Paid / Principal</Th>
                        <Th>Status</Th>
                        <Th>Log hours</Th>
                        <Th>Action</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {active.map((ev) => (
                        <Tr key={ev.item.id}>
                          <Td>
                            <div className="font-medium text-fg">{ev.item.title}</div>
                            <div className="text-xs text-muted">{ev.item.area}</div>
                          </Td>
                          <Td numeric>
                            {ev.paidHours.toFixed(1)} / {ev.item.principalHours.toFixed(1)}h
                          </Td>
                          <Td>
                            <Badge tone={ev.item.status === 'planned' ? 'info' : 'warn'}>
                              {ev.item.status.replace('_', ' ')}
                            </Badge>
                          </Td>
                          <Td>
                            <Input
                              type="number"
                              step="any"
                              aria-label={`Hours for ${ev.item.title}`}
                              className="w-20"
                              value={hoursByItem[ev.item.id] ?? '4'}
                              onChange={(e) =>
                                setHoursByItem((p) => ({ ...p, [ev.item.id]: e.target.value }))
                              }
                            />
                          </Td>
                          <Td>
                            <div className="flex flex-wrap gap-1.5">
                              {sprint && (
                                <Button
                                  size="sm"
                                  disabled={busyId === ev.item.id}
                                  onClick={() => handleLog(ev.item, sprint.id)}
                                >
                                  Paint
                                </Button>
                              )}
                              {me.isAdmin && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={busyId === ev.item.id}
                                  onClick={() => handleSignOff(ev.item)}
                                >
                                  Sign off
                                </Button>
                              )}
                            </div>
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            );
          }}
        </DataState>
      </div>
    </AppShell>
  );
}
