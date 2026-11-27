# Truss (tech-debt paydown)

A debt register where each item has a principal (hours to fix) and an interest (hours lost per sprint to living with it), a sprint budget set from team capacity, an avalanche planner that picks the best payback within that budget, and an evidence check that requires large interest claims to be measured rather than asserted.

![Screenshot](apps/debt-truss/docs/screenshot.png)


## This repository

```text
apps/debt-truss/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## 1. The problem and rules it supports

"We spend 20% on tech debt" is a promise nobody can audit when refactor tickets have no price. Truss enforces five explicit paydown rules:
- **Break-even & avalanche rank:** `remainingPrincipal / interestHoursPerSprint` in sprints; pays back inside `HORIZON_SPRINTS` (6) when ≤ 6. Ranked highest `interest / remainingPrincipal` first.
- **Sprint planner:** `planSprint(items, budget)` allocates whole items in avalanche order and fills the tail with a partial chunk of at least `MIN_CHUNK_HOURS` (4), never exceeding budget and never planning beyond-horizon items unless `blocks` is true.
- **Compounding interest:** Carrying cost accrues at `COMPOUNDING_RATE` (3%/sprint) when `compounding` is true.
- **Debt service ratio:** `Σ interest (open + accepted) / sprint capacity`. Above `SATURATED` (15%) the planner suggests +5% debt share.
- **Evidence & acceptance:** Claims > 8 h/sprint need an `InterestReading` from the last 3 sprints. Accepting debt is lead-only (an owner cannot accept their own debt), requires a 20+ character reason, sets a review date 6 sprints ahead, and still counts in the service ratio.

## 2. What it looks like

A steel through-truss bridge across a river at dusk (with a designed daylight variant). Each span is a codebase area, each riveted member a debt item whose thickness encodes principal hours. Oxide blooms proportional to sprint interest (darker when compounding), fresh grey-blue paint wipes across as hours are logged, planned members carry a swing-stage scaffold, and the pier water mark shows the debt service ratio.

- **Lenses (1–5):** Interest rate, Principal, Age, Kind, Status.
- **Tools:** **Rust survey**, **Paint plan**, **Swing stage**, **Gauge reading**, **Inspection report**.
- **Fallbacks:** Accessible list view (`ViewToggle`) sharing the exact same rank comparator, reduced-motion support, and pure SVG rendering (`?nowebgl` compatible).

## 3. Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a Fabric capacity
- Edit permission on the workspace
- Node.js 20+

## 4. Run locally

```bash
# At repo root
npm install

# Demo mode (in-memory seed + persona switcher) on port 5334
npm run dev -w @x10/debt-truss

# Fabric local dev mode
npm run dev:fabric -w @x10/debt-truss
```

## 5. Deploy

```bash
cd apps/debt-truss
npx rayfin up --workspace-id <workspace-id>
```

## 6. Seed

```bash
cd apps/debt-truss
npm run seed:fabric -- --admin-email you@org.com
```

The first persona (`Tech lead`) is seeded as admin.

## 7. How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `DebtItem` | Priced debt items with principal, interest, compounding, status | Read all authenticated; write `claims.sub.eq(item.ownerSub)` |
| `Sprint` | Sprint capacity and debt share % | Read all authenticated; write `claims.sub.eq(item.leadSub)` + admin in domain |
| `PaydownEntry` | Hours logged against a debt item | Read all authenticated; write `claims.sub.eq(item.ownerSub)` |
| `InterestReading` | Measured hours lost (incident log, CI timing, survey, estimate) | Read all authenticated; write `claims.sub.eq(item.ownerSub)` |

## 8. Known limits

- Lead-only acceptance, separation of duties (owner cannot accept own debt), and paid sign-off are enforced in `src/domain/debt.ts` in addition to row-level owner/lead policies.
- Supports engineering capacity planning; not formal financial or audit advice.

## 9. Later

- Jira/GitHub issue sync for principal estimates
- Automated CI timing ingestion into `InterestReading`

## 10. Gallery

**Title:** `12 Days of Fabric Apps: Day 11.2 – Truss`

**Blurb:** Engineering teams promise 20% for tech debt but rarely price what they are paying down. Truss turns your debt register into a steel through-truss bridge built on Microsoft Fabric Apps for AI at Work. Member thickness shows principal hours, oxide blooms at the rate of sprint interest, and fresh paint wipes across as hours are logged. An avalanche planner packs the sprint budget without exceeding capacity, blocks unmeasured high-interest claims, and flags debt saturation right on the pier gauge.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
