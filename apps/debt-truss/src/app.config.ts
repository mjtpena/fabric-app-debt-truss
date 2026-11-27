/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-admin', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Tech lead' },
  { sub: 'demo-eng-1', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Engineer (Checkout)' },
  { sub: 'demo-eng-2', name: 'Jordan Lee', email: 'jordan@example.com', isAdmin: false, role: 'Engineer (Auth)' },
  { sub: 'demo-eng-3', name: 'Casey Patel', email: 'casey@example.com', isAdmin: false, role: 'Engineer (Pipeline)' },
];

export const config: AppConfig<Schema> = {
  appId: 'debt-truss',
  title: 'Truss',
  tagline: 'Tech-debt paydown & payback',
  accent: 'ember',
  logoPaths: [
    'M2 18h20',
    'M4 18L8 8l4 10 4-10 4 10',
    'M6 8h12',
    'M4 18v3',
    'M20 18v3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Bridge', end: true },
    { to: '/survey', label: 'Rust survey' },
    { to: '/plan', label: 'Paint plan' },
    { to: '/stage', label: 'Swing stage' },
    { to: '/gauge', label: 'Gauge reading' },
    { to: '/report', label: 'Inspection report' },
    { to: '/about', label: 'About' },
  ],
};
