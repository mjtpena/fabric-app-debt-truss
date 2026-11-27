import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type LensOption,
  type TodayItem,
} from '@x10/shared/ui';

import { loadDebtSnapshot } from '../domain/debt';
import {
  computeDebtServiceRatio,
  evaluateDebtItems,
  rankEvaluatedItems,
  type TrussLens,
} from '../domain/rules';
import type { Schema } from '../model';
import { TrussBridgeStage } from '../stage/TrussBridgeStage';

const LENSES: LensOption<TrussLens>[] = [
  { value: 'rate', label: 'Interest rate' },
  { value: 'principal', label: 'Principal' },
  { value: 'age', label: 'Age' },
  { value: 'kind', label: 'Kind' },
  { value: 'status', label: 'Status' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<TrussLens>('rate');
  const [roleMode, setRoleMode] = useState<'lead' | 'engineer'>('lead');
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const load = useCallback(() => loadDebtSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  useHotkeys({
    '1': () => setLens('rate'),
    '2': () => setLens('principal'),
    '3': () => setLens('age'),
    '4': () => setLens('kind'),
    '5': () => setLens('status'),
    v: () => setRoleMode((r) => (r === 'lead' ? 'engineer' : 'lead')),
    Escape: () => setFocusedId(null),
  });

  const now = useMemo(() => new Date(), []);

  const legendItems = useMemo(() => {
    if (lens === 'rate') {
      return [
        { label: 'Compounding oxide', color: '#8c3419' },
        { label: 'High rate (≥25%/sp)', color: '#c46334' },
        { label: 'Moderate rate', color: '#b88246' },
        { label: 'Fresh paint (paid)', color: '#7e9cb8' },
      ];
    }
    if (lens === 'status') {
      return [
        { label: 'Planned (swing stage)', color: '#f2b866' },
        { label: 'In progress / Paid', color: '#7e9cb8' },
        { label: 'Open', color: '#c46334' },
        { label: 'Accepted', color: '#8c7a6b' },
      ];
    }
    return [
      { label: 'Heavy oxide', color: '#8c3419' },
      { label: 'Active rust', color: '#c46334' },
      { label: 'Painted steel', color: '#7e9cb8' },
    ];
  }, [lens]);

  return (
    <AppShell immersive>
      <DataState state={state}>
        {(data) => {
          const currentSprint = data.sprints[0];
          const evaluated = evaluateDebtItems(data.items, data.sprints, data.paydowns, data.readings, now);
          const ranked = rankEvaluatedItems(evaluated, lens);
          const serviceRatio = currentSprint
            ? computeDebtServiceRatio(data.items, currentSprint.capacityHours)
            : 0;

          const todayItems: TodayItem[] = [];
          for (const ev of ranked) {
            if (!ev.evidenceValid) {
              todayItems.push({
                id: ev.item.id,
                title: ev.item.title,
                meta: `Unmeasured ${ev.item.interestHoursPerSprint} h/sp claim · needs Gauge reading`,
                severity: 'bad',
              });
            } else if (ev.reviewDue) {
              todayItems.push({
                id: ev.item.id,
                title: ev.item.title,
                meta: `Accepted debt due for review (${ev.item.reviewOn})`,
                severity: 'warn',
              });
            } else if (ev.item.status === 'open' && ev.paysBackInHorizon && ev.interestRate >= 0.15) {
              todayItems.push({
                id: ev.item.id,
                title: ev.item.title,
                meta: `Unplanned · pays back in ${ev.breakEvenSprints.toFixed(1)} sprints`,
                severity: 'warn',
              });
            }
          }
          const today = todayItems.slice(0, 5);

          return (
            <StagePage
              label="Bridge"
              view={view}
              title={currentSprint ? `${currentSprint.label} · Steel Truss` : 'Steel Truss'}
              meta={`${data.items.length} members · DSR ${(serviceRatio * 100).toFixed(1)}%`}
              breadcrumb={
                focusedId
                  ? [
                      { label: 'Bridge', onClick: () => setFocusedId(null) },
                      {
                        label:
                          ranked.find((r) => r.item.id === focusedId)?.item.title.slice(0, 32) ?? 'Member',
                      },
                    ]
                  : [{ label: 'Bridge' }]
              }
              topRight={
                <ViewToggle
                  value={view}
                  onChange={setView}
                  stageLabel="Bridge"
                  glass={view === 'stage'}
                />
              }
              lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
              legend={<Legend title="Truss key" items={legendItems} collapsible />}
              bottomRight={
                <ViewAsSwitch
                  options={[
                    { value: 'lead', label: 'Tech lead' },
                    { value: 'engineer', label: 'My items' },
                  ]}
                  value={roleMode}
                  onChange={setRoleMode}
                />
              }
              side={
                <TodayPanel
                  bare
                  items={today}
                  activeId={focusedId}
                  onSelect={(item) => setFocusedId(item.id === focusedId ? null : item.id)}
                />
              }
              sideCount={today.length}
              stage={
                <TrussBridgeStage
                  rankedItems={ranked}
                  serviceRatio={serviceRatio}
                  lens={lens}
                  focusedId={focusedId}
                  onSelect={(id) => setFocusedId(id === focusedId ? null : id)}
                  roleFilterSub={roleMode === 'engineer' ? me.sub : null}
                />
              }
              list={
                <div className="mx-auto max-w-6xl p-4 sm:p-6">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Area</Th>
                          <Th>Debt item</Th>
                          <Th>Kind</Th>
                          <Th numeric>Rem. h</Th>
                          <Th numeric>Int. h/sp</Th>
                          <Th numeric>Break-even</Th>
                          <Th numeric>Rate</Th>
                          <Th>Status</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {ranked.map((ev) => (
                          <Tr
                            key={ev.item.id}
                            data-testid={`debt-row-${ev.item.id}`}
                            onClick={() => setFocusedId(ev.item.id)}
                            className={focusedId === ev.item.id ? 'bg-accent-3/40' : undefined}
                          >
                            <Td className="font-medium text-fg">{ev.item.area}</Td>
                            <Td>
                              <div className="font-medium text-fg">{ev.item.title}</div>
                              <div className="flex flex-wrap gap-1 text-xs text-muted">
                                <span>{ev.item.ownerName}</span>
                                {ev.item.compounding && <Badge tone="bad">Compounding</Badge>}
                                {!ev.evidenceValid && <Badge tone="bad">No reading</Badge>}
                                {ev.reviewDue && <Badge tone="warn">Review due</Badge>}
                              </div>
                            </Td>
                            <Td>
                              <Badge tone="neutral">{ev.item.kind}</Badge>
                            </Td>
                            <Td numeric>{ev.remainingPrincipal.toFixed(1)}</Td>
                            <Td numeric>{ev.item.interestHoursPerSprint.toFixed(1)}</Td>
                            <Td numeric>
                              {Number.isFinite(ev.breakEvenSprints)
                                ? `${ev.breakEvenSprints.toFixed(1)} sp`
                                : '—'}
                            </Td>
                            <Td numeric>{(ev.interestRate * 100).toFixed(0)}%</Td>
                            <Td>
                              <Badge
                                tone={
                                  ev.item.status === 'paid'
                                    ? 'ok'
                                    : ev.item.status === 'planned'
                                      ? 'info'
                                      : ev.item.status === 'accepted'
                                        ? 'neutral'
                                        : 'warn'
                                }
                              >
                                {ev.item.status.replace('_', ' ')}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              }
            />
          );
        }}
      </DataState>
    </AppShell>
  );
}
