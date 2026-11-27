import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Checkbox,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { acceptDebtItem, createDebtItem, loadDebtSnapshot } from '../domain/debt';
import { computeBreakEvenSprints, computeInterestRate, evaluateDebtItems } from '../domain/rules';
import type { DebtItem, DebtKind, Schema } from '../model';

export function RustSurveyPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Checkout');
  const [kind, setKind] = useState<DebtKind>('code');
  const [principal, setPrincipal] = useState('20');
  const [interest, setInterest] = useState('5');
  const [compounding, setCompounding] = useState(false);
  const [blocks, setBlocks] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [acceptTarget, setAcceptTarget] = useState<DebtItem | null>(null);
  const [acceptReason, setAcceptReason] = useState('');
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [acceptNotice, setAcceptNotice] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const previewBe = computeBreakEvenSprints(Number(principal) || 0, Number(interest) || 0);
  const previewRate = computeInterestRate(Number(principal) || 0, Number(interest) || 0);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await createDebtItem(
        store,
        me,
        {
          title,
          area,
          kind,
          principalHours: Number(principal),
          interestHoursPerSprint: Number(interest),
          compounding,
          blocks,
        },
        now,
      );
      setTitle('');
      await state.reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not log debt item.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptTarget) return;
    setAcceptError(null);
    setAcceptNotice(null);
    try {
      await acceptDebtItem(store, me, acceptTarget, acceptReason, now);
      setAcceptNotice(`Accepted "${acceptTarget.title}" with 6-sprint review date.`);
      setAcceptTarget(null);
      setAcceptReason('');
      await state.reload();
    } catch (err) {
      setAcceptError(err instanceof Error ? err.message : 'Acceptance refused.');
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Rust survey" meta="Log tech debt with live break-even & accept governance" />

        <DataState state={state}>
          {(data) => {
            const evaluated = evaluateDebtItems(data.items, data.sprints, data.paydowns, data.readings, now);
            const openItems = evaluated.filter((e) => e.item.status === 'open' || e.item.status === 'planned');
            return (
              <div className="space-y-6">
                <Section title="Log a new debt item">
                  <form onSubmit={handleCreate} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Title" htmlFor="debt-title">
                        <Input
                          id="debt-title"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g. Replace legacy retry loop"
                          required
                        />
                      </Field>
                      <Field label="Area" htmlFor="debt-area">
                        <Select id="debt-area" value={area} onChange={(e) => setArea(e.target.value)}>
                          {['Checkout', 'Auth', 'Billing', 'Pipeline', 'Edge'].map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Kind" htmlFor="debt-kind">
                        <Select id="debt-kind" value={kind} onChange={(e) => setKind(e.target.value as DebtKind)}>
                          {(['code', 'test', 'build', 'infra', 'docs', 'data'] as DebtKind[]).map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Principal (hours to fix)" htmlFor="debt-principal">
                        <Input
                          id="debt-principal"
                          type="number"
                          step="any"
                          value={principal}
                          onChange={(e) => setPrincipal(e.target.value)}
                        />
                      </Field>
                      <Field label="Interest (hours lost / sprint)" htmlFor="debt-interest">
                        <Input
                          id="debt-interest"
                          type="number"
                          step="any"
                          value={interest}
                          onChange={(e) => setInterest(e.target.value)}
                        />
                      </Field>
                    </div>
                    <div className="flex flex-wrap gap-6">
                      <Checkbox
                        label="Compounding (+3% per sprint)"
                        checked={compounding}
                        onChange={setCompounding}
                      />
                      <Checkbox
                        label="Blocks an in-horizon item"
                        checked={blocks}
                        onChange={setBlocks}
                      />
                    </div>
                    <StatStrip>
                      <Stat
                        label="Break-even"
                        value={Number.isFinite(previewBe) ? `${previewBe.toFixed(1)} sprints` : '—'}
                      />
                      <Stat label="Interest rate" value={`${(previewRate * 100).toFixed(0)}% / sprint`} />
                      <Stat label="Horizon (≤6 sp)" value={previewBe <= 6 ? 'Pays back' : 'Beyond horizon'} />
                    </StatStrip>
                    {formError && <InlineError error={formError} />}
                    <Button type="submit" disabled={saving}>
                      {saving ? 'Logging…' : 'Log debt item'}
                    </Button>
                  </form>
                </Section>

                {acceptTarget && (
                  <Section title={`Accept debt: ${acceptTarget.title}`}>
                    <form onSubmit={handleAccept} className="space-y-4">
                      <Field label="Acceptance reason (20+ chars)" htmlFor="accept-reason">
                        <TextArea
                          id="accept-reason"
                          rows={2}
                          value={acceptReason}
                          onChange={(e) => setAcceptReason(e.target.value)}
                          placeholder="Explain why we are accepting this debt for 6 sprints…"
                        />
                      </Field>
                      {acceptError && <InlineError error={acceptError} />}
                      <div className="flex gap-2">
                        <Button type="submit">Confirm accept (lead)</Button>
                        <Button type="button" variant="ghost" onClick={() => setAcceptTarget(null)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </Section>
                )}

                {acceptNotice && (
                  <div className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-fg">
                    {acceptNotice}
                  </div>
                )}

                <Section title="Open & planned debt items">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Title</Th>
                          <Th>Area</Th>
                          <Th numeric>Principal</Th>
                          <Th numeric>Interest</Th>
                          <Th numeric>Break-even</Th>
                          <Th>Action</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {openItems.map((ev) => (
                          <Tr key={ev.item.id}>
                            <Td className="font-medium text-fg">{ev.item.title}</Td>
                            <Td>{ev.item.area}</Td>
                            <Td numeric>{ev.remainingPrincipal.toFixed(1)}h</Td>
                            <Td numeric>{ev.item.interestHoursPerSprint.toFixed(1)}h</Td>
                            <Td numeric>
                              <Badge tone={ev.paysBackInHorizon ? 'ok' : 'warn'}>
                                {ev.breakEvenSprints.toFixed(1)} sp
                              </Badge>
                            </Td>
                            <Td>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setAcceptTarget(ev.item);
                                  setAcceptReason('');
                                  setAcceptError(null);
                                }}
                              >
                                Accept debt
                              </Button>
                            </Td>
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
