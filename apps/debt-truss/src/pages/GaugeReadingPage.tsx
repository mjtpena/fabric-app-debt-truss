import { useCallback, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadDebtSnapshot, recordInterestReading } from '../domain/debt';
import type { ReadingMethod, Schema } from '../model';

export function GaugeReadingPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const [itemId, setItemId] = useState('');
  const [hoursLost, setHoursLost] = useState('14');
  const [method, setMethod] = useState<ReadingMethod>('incident_log');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Gauge reading" meta="Measure actual interest lost per sprint" />
        <DataState state={state}>
          {(data) => {
            const sprint = data.sprints[0];
            const openItems = data.items.filter((i) => i.status !== 'paid');
            const selectedId = itemId || openItems[0]?.id || '';

            async function handleSubmit(e: React.FormEvent) {
              e.preventDefault();
              if (!sprint || !selectedId) return;
              setError(null);
              setSaving(true);
              try {
                await recordInterestReading(store, me, selectedId, sprint.id, {
                  hoursLost: Number(hoursLost),
                  method,
                  note,
                });
                setNote('');
                await state.reload();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not record reading.');
              } finally {
                setSaving(false);
              }
            }

            return (
              <div className="space-y-6">
                <Section title="Record interest reading">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Debt item" htmlFor="reading-item">
                        <Select
                          id="reading-item"
                          value={selectedId}
                          onChange={(e) => setItemId(e.target.value)}
                        >
                          {openItems.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.area}: {i.title}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Hours lost" htmlFor="reading-hours">
                        <Input
                          id="reading-hours"
                          type="number"
                          step="any"
                          value={hoursLost}
                          onChange={(e) => setHoursLost(e.target.value)}
                        />
                      </Field>
                      <Field label="Method" htmlFor="reading-method">
                        <Select
                          id="reading-method"
                          value={method}
                          onChange={(e) => setMethod(e.target.value as ReadingMethod)}
                        >
                          <option value="incident_log">Incident log</option>
                          <option value="ci_timing">CI timing</option>
                          <option value="survey">Survey</option>
                          <option value="estimate">Estimate</option>
                        </Select>
                      </Field>
                    </div>
                    <Field label="Note" htmlFor="reading-note">
                      <Input
                        id="reading-note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Link or summary of measurement"
                      />
                    </Field>
                    {error && <InlineError error={error} />}
                    <Button type="submit" disabled={saving}>
                      {saving ? 'Recording…' : 'Record reading'}
                    </Button>
                  </form>
                </Section>

                <Section title="Recorded readings">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Debt item</Th>
                          <Th>Method</Th>
                          <Th numeric>Hours lost</Th>
                          <Th>Note</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {data.readings.map((r) => {
                          const item = data.items.find((i) => i.id === r.debtItemId);
                          return (
                            <Tr key={r.id}>
                              <Td className="font-medium text-fg">{item?.title ?? r.debtItemId}</Td>
                              <Td>
                                <Badge tone="neutral">{r.method.replace('_', ' ')}</Badge>
                              </Td>
                              <Td numeric>{r.hoursLost.toFixed(1)}h</Td>
                              <Td className="text-muted">{r.note ?? '—'}</Td>
                            </Tr>
                          );
                        })}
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
