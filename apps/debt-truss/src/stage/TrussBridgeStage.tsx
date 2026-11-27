import { useMemo } from 'react';

import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import { SATURATED } from '../domain/config';
import type { EvaluatedDebtItem, TrussLens } from '../domain/rules';

interface Props {
  rankedItems: EvaluatedDebtItem[];
  serviceRatio: number;
  lens: TrussLens;
  focusedId: string | null;
  onSelect: (id: string) => void;
  roleFilterSub: string | null;
}

const AREAS = ['Checkout', 'Auth', 'Billing', 'Pipeline', 'Edge'];

export function TrussBridgeStage({
  rankedItems,
  serviceRatio,
  lens,
  focusedId,
  onSelect,
  roleFilterSub,
}: Props) {
  const reducedMotion = useReducedMotion();
  const colors = useThemeColors();
  const dark = colors.dark;

  const visibleItems = useMemo(() => {
    if (!roleFilterSub) return rankedItems;
    return rankedItems.filter((e) => e.item.ownerSub === roleFilterSub);
  }, [rankedItems, roleFilterSub]);

  // Dusk / daylight bridge palette (ember + steel grey-blue, never red+green kitsch)
  const skyTop = dark ? '#101622' : '#d8e1ec';
  const skyBot = dark ? '#251e28' : '#efe3d6';
  const waterTop = dark ? '#0d1520' : '#9cb2c9';
  const waterBot = dark ? '#080d14' : '#738ca6';
  const steelBase = dark ? '#4d5d6e' : '#58697a';
  const steelPaint = dark ? '#7e9cb8' : '#5c82a3';
  const rustLight = '#c46334';
  const rustDeep = '#8c3419';
  const lampGlow = '#f2b866';
  const inkMain = dark ? '#eef2f6' : '#1b222c';
  const inkMuted = dark ? '#98a6b5' : '#4a5766';

  const W = 1040;
  const H = 560;
  const deckY = 340;
  const topChordY = 170;
  const spanLeft = 70;
  const spanW = 180;

  // Map items onto the 5 spans in exact ranked order
  const byArea = useMemo(() => {
    const map = new Map<string, EvaluatedDebtItem[]>();
    for (const area of AREAS) map.set(area, []);
    for (const ev of visibleItems) {
      const list = map.get(ev.item.area) ?? map.get('Edge')!;
      list.push(ev);
    }
    return map;
  }, [visibleItems]);

  const memberColor = (ev: EvaluatedDebtItem): string => {
    if (ev.item.status === 'paid') return steelPaint;
    if (lens === 'rate') {
      if (ev.item.compounding) return rustDeep;
      if (ev.interestRate >= 0.25) return rustLight;
      return '#b88246';
    }
    if (lens === 'principal') {
      return ev.remainingPrincipal >= 25 ? rustDeep : '#b88246';
    }
    if (lens === 'age') {
      return ev.sprintsOpen >= 5 ? rustDeep : rustLight;
    }
    if (lens === 'kind') {
      const kindMap: Record<string, string> = {
        code: '#c46334',
        infra: '#5a7ea6',
        data: '#8c6b9b',
        build: '#c99738',
        test: '#6b8f71',
        docs: '#7b8794',
      };
      return kindMap[ev.item.kind] ?? rustLight;
    }
    // status
    if (ev.item.status === 'planned') return lampGlow;
    if (ev.item.status === 'in_progress') return steelPaint;
    if (ev.item.status === 'accepted') return '#8c7a6b';
    return rustLight;
  };

  // Water mark height on left pier for debt service ratio (0..30%)
  const gaugeMax = 0.3;
  const ratioFrac = Math.min(1, serviceRatio / gaugeMax);
  const satFrac = SATURATED / gaugeMax;
  const gaugeTop = 350;
  const gaugeH = 140;
  const waterY = gaugeTop + gaugeH * (1 - ratioFrac);
  const satY = gaugeTop + gaugeH * (1 - satFrac);

  return (
    <div
      className="relative h-full w-[calc(100%-var(--side-w,0px))] overflow-auto select-none"
      style={{ background: skyTop }}
      data-testid="truss-bridge-stage"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto block h-full min-h-[480px] w-full max-w-[1100px]"
        role="img"
        aria-label={`Steel through-truss bridge with ${visibleItems.length} debt members and ${(serviceRatio * 100).toFixed(1)}% debt service ratio`}
      >
        <defs>
          <linearGradient id="truss-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
          <linearGradient id="truss-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={waterTop} />
            <stop offset="100%" stopColor={waterBot} />
          </linearGradient>
          <radialGradient id="lamp-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={lampGlow} stopOpacity="0.65" />
            <stop offset="100%" stopColor={lampGlow} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Dusk / daylight sky */}
        <rect x="0" y="0" width={W} height={deckY + 30} fill="url(#truss-sky)" />

        {/* River */}
        <rect x="0" y={deckY + 30} width={W} height={H - deckY - 30} fill="url(#truss-water)" />

        {/* Water reflections */}
        {AREAS.map((_, idx) => {
          const lx = spanLeft + idx * spanW + spanW / 2;
          return (
            <ellipse
              key={idx}
              cx={lx}
              cy={deckY + 95}
              rx={38}
              ry={7}
              fill={lampGlow}
              opacity={dark ? 0.16 : 0.08}
            />
          );
        })}

        {/* Stone piers */}
        {[spanLeft, spanLeft + spanW * 5].map((px, i) => (
          <rect
            key={i}
            x={px - 22}
            y={deckY}
            width={44}
            height={H - deckY}
            fill={dark ? '#282e38' : '#7a838e'}
            stroke={dark ? '#3f4a59' : '#5b6570'}
            strokeWidth={1.5}
          />
        ))}

        {/* Pier Debt Service Ratio Gauge */}
        <g>
          <rect
            x={spanLeft - 14}
            y={gaugeTop}
            width={28}
            height={gaugeH}
            rx={3}
            fill={dark ? '#141a22' : '#cfd8e3'}
            stroke={steelBase}
          />
          <rect
            x={spanLeft - 14}
            y={waterY}
            width={28}
            height={gaugeTop + gaugeH - waterY}
            rx={2}
            fill={serviceRatio > SATURATED ? rustLight : steelPaint}
            opacity={0.85}
          />
          {/* Saturated 15% mark */}
          <line
            x1={spanLeft - 20}
            y1={satY}
            x2={spanLeft + 20}
            y2={satY}
            stroke={lampGlow}
            strokeWidth={2}
            strokeDasharray="3 2"
          />
          <text
            x={spanLeft}
            y={gaugeTop + gaugeH + 16}
            textAnchor="middle"
            fill={inkMain}
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono, monospace)"
          >
            DSR {(serviceRatio * 100).toFixed(1)}%
          </text>
          <text
            x={spanLeft}
            y={gaugeTop + gaugeH + 28}
            textAnchor="middle"
            fill={serviceRatio > SATURATED ? rustLight : inkMuted}
            fontSize="8.5"
            fontFamily="var(--font-mono, monospace)"
          >
            {serviceRatio > SATURATED ? 'SATURATED' : 'HEALTHY'}
          </text>
        </g>

        {/* Deck & Top Chord */}
        <line x1={spanLeft - 25} y1={deckY} x2={spanLeft + spanW * 5 + 25} y2={deckY} stroke={steelBase} strokeWidth={10} />
        <line x1={spanLeft} y1={topChordY} x2={spanLeft + spanW * 5} y2={topChordY} stroke={steelBase} strokeWidth={7} />

        {/* 5 Through-Truss Spans (one per codebase area) */}
        {AREAS.map((area, spanIdx) => {
          const x0 = spanLeft + spanIdx * spanW;
          const x1 = x0 + spanW;
          const xm = x0 + spanW / 2;
          const areaItems = byArea.get(area) ?? [];

          return (
            <g key={area}>
              {/* Structural verticals & gusset plates */}
              <line x1={x0} y1={topChordY} x2={x0} y2={deckY} stroke={steelBase} strokeWidth={5} />
              <line x1={x1} y1={topChordY} x2={x1} y2={deckY} stroke={steelBase} strokeWidth={5} />
              <circle cx={x0} cy={topChordY} r={5} fill={steelBase} />
              <circle cx={x0} cy={deckY} r={5} fill={steelBase} />

              {/* Deck lamp */}
              <circle cx={xm} cy={deckY - 14} r={22} fill="url(#lamp-halo)" />
              <circle cx={xm} cy={deckY - 14} r={3.5} fill={lampGlow} />

              {/* Span area label */}
              <text
                x={xm}
                y={topChordY - 14}
                textAnchor="middle"
                fill={inkMain}
                fontSize="12"
                fontWeight="700"
                letterSpacing="0.06em"
                fontFamily="var(--font-mono, monospace)"
              >
                {area.toUpperCase()} ({areaItems.length})
              </text>

              {/* Debt items as riveted diagonal & sub-chord truss members */}
              {areaItems.slice(0, 8).map((ev, mIdx) => {
                const isFocused = focusedId === ev.item.id;
                const strokeW = Math.min(11, Math.max(3.5, ev.item.principalHours / 4));
                const tone = memberColor(ev);
                // Alternate diagonal geometry within the span
                const row = Math.floor(mIdx / 2);
                const leftHalf = mIdx % 2 === 0;
                const yA = topChordY + 14 + row * 38;
                const yB = Math.min(deckY - 10, yA + 34);
                const xA = leftHalf ? x0 + 8 : xm;
                const xB = leftHalf ? xm : x1 - 8;

                // Paid paint coat wipes across member
                const paintX = xA + (xB - xA) * ev.paidRatio;
                const paintY = yA + (yB - yA) * ev.paidRatio;

                return (
                  <g
                    key={ev.item.id}
                    onClick={() => onSelect(ev.item.id)}
                    style={{ cursor: 'pointer' }}
                    data-testid={`truss-member-${ev.item.id}`}
                  >
                    {/* Base rusted/oxide member */}
                    <line
                      x1={xA}
                      y1={yA}
                      x2={xB}
                      y2={yB}
                      stroke={tone}
                      strokeWidth={isFocused ? strokeW + 3 : strokeW}
                      strokeLinecap="round"
                      style={{ transition: reducedMotion ? 'none' : 'stroke-width 200ms ease' }}
                    />
                    {/* Fresh grey-blue paint coat proportional to hours paid */}
                    {ev.paidRatio > 0 && (
                      <line
                        x1={xA}
                        y1={yA}
                        x2={paintX}
                        y2={paintY}
                        stroke={steelPaint}
                        strokeWidth={strokeW}
                        strokeLinecap="round"
                      />
                    )}
                    {/* Focus highlight ring */}
                    {isFocused && (
                      <line
                        x1={xA}
                        y1={yA}
                        x2={xB}
                        y2={yB}
                        stroke={lampGlow}
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    )}
                    {/* Planned scaffold & swing-stage work light */}
                    {ev.item.status === 'planned' && (
                      <g>
                        <rect
                          x={(xA + xB) / 2 - 12}
                          y={(yA + yB) / 2 + 4}
                          width={24}
                          height={5}
                          rx={1.5}
                          fill={lampGlow}
                        />
                        <circle cx={(xA + xB) / 2} cy={(yA + yB) / 2 - 2} r={2.8} fill="#fff5dc" />
                      </g>
                    )}
                    {/* Rivets at gusset ends */}
                    <circle cx={xA} cy={yA} r={2.2} fill={dark ? '#d5dde6' : '#2c3642'} />
                    <circle cx={xB} cy={yB} r={2.2} fill={dark ? '#d5dde6' : '#2c3642'} />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Bottom legend strip inside water */}
        <text
          x={W / 2}
          y={H - 18}
          textAnchor="middle"
          fill={dark ? '#9fb3c8' : '#1b2633'}
          fontSize="10.5"
          fontFamily="var(--font-mono, monospace)"
        >
          MEMBER THICKNESS = PRINCIPAL HOURS · OXIDE BLOOM = INTEREST/SPRINT · SWING STAGE = PLANNED THIS SPRINT
        </text>
      </svg>
    </div>
  );
}
